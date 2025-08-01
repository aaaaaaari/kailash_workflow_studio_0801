import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { GoogleIcon, GitHubIcon } from "@/components/icons";
import { useAuth } from "@/hooks/useAuth";
import { ROUTES } from "@/configs/routeConfig";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";

const loginSchema = z.object({
  username: z
    .string()
    .min(1, {
      message: "Username is required.",
    })
    .min(3, {
      message: "Username must be at least 3 characters.",
    })
    .max(20, {
      message: "Username must be less than 20 characters.",
    }),
  password: z
    .string()
    .min(1, {
      message: "Password is required.",
    })
    .min(8, {
      message: "Password must be at least 8 characters.",
    }),
});

type LoginFormData = z.infer<typeof loginSchema>;

function Login() {
  const { login, isLoading, error, clearError } = useAuth();
  
  const form = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      username: "",
      password: "",
    },
  });

  const onSubmit = async (data: LoginFormData) => {
    try {
      if (error) {
        clearError();
      }

      await login(data.username, data.password);
    } catch (err) {
      console.error("Login submission failed:", err);
    }
  };

  const handleInputChange = () => {
    if (error) {
      clearError();
    }
  };

  return (
    <div className="login-container">
      <div className="login-card">
        <div className="login-header">
          <h1 className="login-title animate-in fade-in-0 slide-in-from-top-4 duration-1000 ease-out hover:scale-105 transition-transform hover:text-transparent hover:bg-gradient-to-r hover:from-blue-400 hover:via-purple-500 hover:to-blue-600 hover:bg-clip-text cursor-default">
            Kailash Workflow Studio
          </h1>
          <p className="mt-2 text-sm text-neutral-400">
            Don't have an account yet?&nbsp;
            <a
              className="decoration-2 hover:underline focus:outline-hidden focus:underline font-medium text-indigo-600"
              href={ROUTES.REGISTER}
            >
              Sign up here
            </a>
          </p>
        </div>

        <div className="login-form-container">
          <Button type="button" size="lg" variant="social" className="w-full">
            <GoogleIcon size={16} className="w-4 h-auto" />
            Sign in with Google
          </Button>

          <Button type="button" size="lg" variant="social" className="w-full">
            <GitHubIcon size={16} className="w-4 h-4" />
            Sign in with GitHub
          </Button>

          <div className="login-divider">
            <div className="login-divider-line"></div>
            <span className="login-divider-text">Or</span>
            <div className="login-divider-line"></div>
          </div>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="login-form">
              {error && (
                <div className="error-message mb-4 p-3 bg-red-50 border border-red-200 rounded-md text-red-600 text-sm">
                  {error}
                </div>
              )}

              <FormField
                control={form.control}
                name="username"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Username</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Enter your username"
                        disabled={isLoading}
                        {...field}
                        onChange={(e) => {
                          field.onChange(e);
                          handleInputChange();
                        }}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Password</FormLabel>
                    <FormControl>
                      <Input
                        type="password"
                        placeholder="Enter your password"
                        disabled={isLoading}
                        {...field}
                        onChange={(e) => {
                          field.onChange(e);
                          handleInputChange();
                        }}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <Button
                type="submit"
                size="lg"
                variant="primary"
                className="mt-3"
                disabled={isLoading}
              >
                {isLoading ? "Signing in..." : "Sign in"}
              </Button>
            </form>
          </Form>
        </div>
      </div>
    </div>
  );
}

export default Login;
