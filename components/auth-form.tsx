"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { signIn, signUp } from "@/lib/auth/client";
import { z } from "zod";
import Link from "next/link";

type AuthFormProps = {
  mode: "login" | "signup";
  locale: string;
};

export function AuthForm({ mode, locale }: AuthFormProps) {
  const t = useTranslations("Auth");
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [serverError, setServerError] = useState("");

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    // Email validation
    const emailSchema = z.string().email();
    const emailResult = emailSchema.safeParse(email);
    if (!email) {
      newErrors.email = t("emailRequired");
    } else if (!emailResult.success) {
      newErrors.email = t("invalidEmail");
    }

    // Password validation
    const passwordSchema = z.string().min(8);
    const passwordResult = passwordSchema.safeParse(password);
    if (!password) {
      newErrors.password = t("passwordRequired");
    } else if (!passwordResult.success) {
      newErrors.password = t("passwordMinLength");
    }

    // Confirm password validation (signup only)
    if (mode === "signup") {
      if (!confirmPassword) {
        newErrors.confirmPassword = t("passwordRequired");
      } else if (confirmPassword !== password) {
        newErrors.confirmPassword = t("passwordMismatch");
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError("");

    if (!validateForm()) {
      return;
    }

    setIsLoading(true);

    try {
      if (mode === "signup") {
        const result = await signUp.email({
          email,
          password,
          name: email.split("@")[0],
        });

        if (result.error) {
          setServerError(result.error.message || t("loginError"));
        } else {
          // Redirect to workouts or home
          router.push(`/${locale}/workouts`);
        }
      } else {
        const result = await signIn.email({
          email,
          password,
        });

        if (result.error) {
          setServerError(result.error.message || t("loginError"));
        } else {
          // Redirect to workouts or home
          router.push(`/${locale}/workouts`);
        }
      }
    } catch (error) {
      setServerError(
        error instanceof Error ? error.message : t("loginError")
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto mt-16 bg-white dark:bg-gray-900 rounded-lg shadow-md p-8">
      <h1 className="text-2xl font-bold text-center mb-6">
        {mode === "signup" ? t("signUp") : t("logIn")}
      </h1>

      <form onSubmit={handleSubmit} className="space-y-4">
        {serverError && (
          <div className="text-red-500 text-sm text-center bg-red-50 dark:bg-red-900/20 p-3 rounded">
            {serverError}
          </div>
        )}

        <div>
          <label
            htmlFor="email"
            className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300"
          >
            {t("email")}
          </label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full border border-gray-300 dark:border-gray-700 rounded px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-800 dark:text-white"
            disabled={isLoading}
          />
          {errors.email && (
            <p className="text-red-500 text-sm mt-1">{errors.email}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="password"
            className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300"
          >
            {t("password")}
          </label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full border border-gray-300 dark:border-gray-700 rounded px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-800 dark:text-white"
            disabled={isLoading}
          />
          {errors.password && (
            <p className="text-red-500 text-sm mt-1">{errors.password}</p>
          )}
        </div>

        {mode === "signup" && (
          <div>
            <label
              htmlFor="confirmPassword"
              className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300"
            >
              {t("confirmPassword")}
            </label>
            <input
              id="confirmPassword"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full border border-gray-300 dark:border-gray-700 rounded px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-800 dark:text-white"
              disabled={isLoading}
            />
            {errors.confirmPassword && (
              <p className="text-red-500 text-sm mt-1">
                {errors.confirmPassword}
              </p>
            )}
          </div>
        )}

        <button
          type="submit"
          disabled={isLoading}
          className="w-full bg-blue-600 text-white rounded py-2 font-medium hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
        >
          {isLoading
            ? t("loading")
            : mode === "signup"
            ? t("signUp")
            : t("logIn")}
        </button>
      </form>

      <div className="mt-6 text-center">
        <p className="text-sm text-gray-600 dark:text-gray-400">
          {mode === "signup" ? t("hasAccount") : t("noAccount")}{" "}
          <Link
            href={
              mode === "signup"
                ? `/${locale}/login`
                : `/${locale}/signup`
            }
            className="text-blue-600 hover:underline font-medium"
          >
            {mode === "signup" ? t("logInLink") : t("signUpLink")}
          </Link>
        </p>
      </div>
    </div>
  );
}
