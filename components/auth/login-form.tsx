"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  FiAlertCircle,
  FiArrowRight,
  FiEye,
  FiEyeOff,
  FiGlobe,
  FiLayers,
  FiLoader,
  FiLock,
  FiMail,
  FiMoon,
  FiShield,
  FiSun,
  FiUsers,
} from "react-icons/fi";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";

function getSafeRedirectPath(raw: unknown): string {
  if (typeof raw === "string" && raw.startsWith("/") && !raw.startsWith("//")) {
    return raw;
  }
  return "/admin";
}

const HIGHLIGHTS = [
  {
    icon: FiGlobe,
    title: "Dynamic Institution Website",
    description:
      "Manage notices, faculty, gallery, mandatory disclosures, and TC verification in real time.",
  },
  {
    icon: FiUsers,
    title: "Admissions Desk",
    description:
      "Capture student enquiries, schedule campus visits, and track admissions across stages.",
  },
  {
    icon: FiShield,
    title: "Isolated Tenant Security",
    description:
      "Strict role-based access control for School Admins, Website Coordinators, and Admissions Officers.",
  },
];

const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid work email address"),
  password: z.string().min(1, "Enter your password"),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export function LoginForm() {
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState("");

  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    mode: "onTouched",
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const isDark = resolvedTheme === "dark";

  async function onSubmit(values: LoginFormValues) {
    setServerError("");

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          email: values.email.toLowerCase(),
          password: values.password,
        }),
      });

      const data = await res.json().catch(() => null);

      if (!res.ok) {
        setServerError(
          data?.error || "Login failed. Please check your credentials.",
        );
        return;
      }

      router.push(getSafeRedirectPath(data?.redirectTo));
      router.refresh();
    } catch {
      setServerError("Network error while signing in. Please try again.");
    }
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-background text-foreground">
      {/* Ambient SaaS Grid + Radial Spotlight Background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_80%_55%_at_50%_-10%,color-mix(in_oklab,var(--primary)_16%,transparent),transparent)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,color-mix(in_oklab,var(--border)_55%,transparent)_1px,transparent_1px),linear-gradient(to_bottom,color-mix(in_oklab,var(--border)_55%,transparent)_1px,transparent_1px)] bg-[size:3.25rem_3.25rem] [mask-image:radial-gradient(ellipse_75%_65%_at_50%_35%,#000_55%,transparent_100%)]"
      />

      {/* Top Floating Bar */}
      <div className="relative z-10 mx-auto flex max-w-6xl items-center justify-between px-4 pt-5 sm:px-6 lg:px-8">
        <div className="flex items-center gap-2.5 lg:invisible">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs">
            <FiLayers className="h-4 w-4" />
          </div>
          <span className="text-sm font-bold tracking-tight">Skoolium</span>
        </div>

        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label="Toggle theme"
          onClick={() => setTheme(isDark ? "light" : "dark")}
          className="h-8 w-8 rounded-full bg-card/80 backdrop-blur"
        >
          <FiSun className="hidden h-4 w-4 dark:block" />
          <FiMoon className="block h-4 w-4 dark:hidden" />
        </Button>
      </div>

      {/* Main Split Container */}
      <div className="relative z-10 mx-auto grid min-h-[calc(100vh-4rem)] max-w-6xl items-center gap-10 px-4 py-8 sm:px-6 lg:grid-cols-12 lg:px-8">
        {/* Left Brand & Value Panel (Desktop) */}
        <div className="hidden flex-col justify-between space-y-8 lg:col-span-6 lg:flex">
          <div className="space-y-5">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
                <FiLayers className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-lg font-bold tracking-tight">
                    Skoolium
                  </span>
                  <Badge
                    variant="secondary"
                    className="text-[10px] font-semibold uppercase tracking-wider"
                  >
                    Workspace
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  Multi-Tenant Education Cloud
                </p>
              </div>
            </div>

            <h1 className="text-3xl font-bold tracking-tight text-foreground xl:text-4xl">
              Run your institution&apos;s website and admissions from one place.
            </h1>

            <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
              Built for K–12 schools, preschools, and colleges to publish
              verified campus updates and manage student admissions
              effortlessly.
            </p>
          </div>

          <div className="space-y-4">
            {HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex items-start gap-3.5 rounded-xl border border-border/70 bg-card/60 p-3.5 backdrop-blur-xs"
                >
                  <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="text-xs font-semibold text-foreground">
                      {item.title}
                    </h2>
                    <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                      {item.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Sign-In Card */}
        <div className="mx-auto w-full max-w-md lg:col-span-6 lg:ml-auto lg:mr-0">
          <Card className="border-border/80 bg-card/95 shadow-xl shadow-black/5 backdrop-blur dark:shadow-black/30">
            <CardHeader className="space-y-1.5 pb-4">
              <div className="flex items-center justify-between">
                <Badge
                  variant="outline"
                  className="border-primary/25 bg-primary/10 text-[10px] font-semibold uppercase tracking-wider text-primary"
                >
                  Admin &amp; Staff Portal
                </Badge>
              </div>
              <CardTitle className="pt-1 text-xl font-bold tracking-tight">
                Welcome back
              </CardTitle>
              <CardDescription>
                Sign in with your institutional credentials to access your
                workspace.
              </CardDescription>
            </CardHeader>

            <CardContent>
              <form
                onSubmit={handleSubmit(onSubmit)}
                noValidate
                className="space-y-4"
              >
                {serverError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-xs text-destructive"
                  >
                    <FiAlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>{serverError}</span>
                  </div>
                )}

                <Controller
                  control={control}
                  name="email"
                  render={({ field, fieldState }) => (
                    <div className="space-y-1.5">
                      <Label htmlFor="login-email">Work Email</Label>
                      <div className="relative">
                        <FiMail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                          id="login-email"
                          type="email"
                          autoComplete="email"
                          disabled={isSubmitting}
                          placeholder="admin@greenvalley.in"
                          className="h-10 pl-9"
                          aria-invalid={fieldState.invalid}
                          {...field}
                        />
                      </div>
                      {fieldState.error?.message && (
                        <p
                          role="alert"
                          className="text-[11px] font-medium text-destructive"
                        >
                          {fieldState.error.message}
                        </p>
                      )}
                    </div>
                  )}
                />

                <Controller
                  control={control}
                  name="password"
                  render={({ field, fieldState }) => (
                    <div className="space-y-1.5">
                      <Label htmlFor="login-password">Password</Label>
                      <div className="relative">
                        <FiLock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                          id="login-password"
                          type={showPassword ? "text" : "password"}
                          autoComplete="current-password"
                          disabled={isSubmitting}
                          placeholder="Enter your password"
                          className="h-10 pl-9 pr-10"
                          aria-invalid={fieldState.invalid}
                          {...field}
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          disabled={isSubmitting}
                          onClick={() => setShowPassword((prev) => !prev)}
                          aria-label={
                            showPassword ? "Hide password" : "Show password"
                          }
                          className="absolute inset-y-0 right-0 h-full w-10 text-muted-foreground hover:text-foreground"
                        >
                          {showPassword ? (
                            <FiEyeOff className="h-4 w-4" />
                          ) : (
                            <FiEye className="h-4 w-4" />
                          )}
                        </Button>
                      </div>
                      {fieldState.error?.message && (
                        <p
                          role="alert"
                          className="text-[11px] font-medium text-destructive"
                        >
                          {fieldState.error.message}
                        </p>
                      )}
                    </div>
                  )}
                />

                <Button
                  type="submit"
                  size="lg"
                  disabled={isSubmitting}
                  className="mt-2 h-10 w-full gap-2 font-semibold"
                >
                  {isSubmitting ? (
                    <>
                      <FiLoader className="h-4 w-4 animate-spin" />
                      <span>Signing in...</span>
                    </>
                  ) : (
                    <>
                      <span>Sign In to Workspace</span>
                      <FiArrowRight className="h-4 w-4" />
                    </>
                  )}
                </Button>
              </form>
            </CardContent>

            <Separator />

            <CardFooter className="flex items-center justify-between py-3.5 text-[11px] text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <FiShield className="h-3.5 w-3.5 text-primary" />
                Encrypted session
              </span>
              <span>Contact your school admin for access</span>
            </CardFooter>
          </Card>
        </div>
      </div>
    </div>
  );
}
