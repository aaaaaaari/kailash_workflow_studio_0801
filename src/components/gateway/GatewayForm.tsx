import React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import type { Gateway, GatewayCreateRequest } from "@/types/gateway";

const gatewayFormSchema = z.object({
  name: z.string().min(1, "Name is required").max(100, "Name is too long"),
  environment: z.enum(["development", "staging", "production"]),
  host: z.string().min(1, "Host is required"),
  port: z.number().min(1).max(65535),
  channels: z
    .array(z.enum(["api", "cli", "mcp"]))
    .min(1, "Select at least one channel"),
  description: z.string().optional(),
  tags: z.string().optional(),
});

type GatewayFormValues = z.infer<typeof gatewayFormSchema>;

interface GatewayFormProps {
  gateway?: Gateway;
  onSubmit: (data: GatewayCreateRequest) => void;
  onCancel: () => void;
  isSubmitting?: boolean;
  hideButtons?: boolean;
  formId?: string;
}

export const GatewayForm: React.FC<GatewayFormProps> = ({
  gateway,
  onSubmit,
  onCancel,
  isSubmitting = false,
  hideButtons = false,
  formId,
}) => {
  const form = useForm<GatewayFormValues>({
    resolver: zodResolver(gatewayFormSchema),
    defaultValues: {
      name: gateway?.name || "",
      environment: gateway?.environment || "development",
      host: gateway?.host || "",
      port: gateway?.port || 8080,
      channels: gateway?.channels || ["api"],
      description: "",
      tags: "",
    },
  });

  const handleSubmit = (values: GatewayFormValues) => {
    const data: GatewayCreateRequest = {
      name: values.name,
      environment: values.environment,
      host: values.host,
      port: values.port,
      channels: values.channels,
      description: values.description,
      tags: values.tags
        ? values.tags.split(",").map((tag) => tag.trim())
        : undefined,
    };
    onSubmit(data);
  };

  return (
    <Form {...form}>
      <form
        id={formId}
        onSubmit={form.handleSubmit(handleSubmit)}
        className="space-y-6"
      >
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="form-label">Gateway Name</FormLabel>
              <FormControl>
                <Input
                  placeholder="My API Gateway"
                  {...field}
                  className="form-input"
                />
              </FormControl>
              <FormDescription className="text-gray-400">
                A unique name for your gateway
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="environment"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="form-label">Environment</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger className="form-input">
                    <SelectValue placeholder="Select an environment" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent className="bg-[#1a1a1a] border-[#444] text-white">
                  <SelectItem value="development">Development</SelectItem>
                  <SelectItem value="staging">Staging</SelectItem>
                  <SelectItem value="production">Production</SelectItem>
                </SelectContent>
              </Select>
              <FormDescription className="text-gray-400">
                The deployment environment for this gateway
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="host"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="form-label">Host</FormLabel>
                <FormControl>
                  <Input
                    placeholder="gateway.example.com"
                    {...field}
                    className="form-input"
                  />
                </FormControl>
                <FormDescription className="text-gray-400">
                  The hostname or IP address
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="port"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="form-label">Port</FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    placeholder="8080"
                    {...field}
                    onChange={(e) =>
                      field.onChange(parseInt(e.target.value, 10))
                    }
                    className="form-input"
                  />
                </FormControl>
                <FormDescription className="text-gray-400">
                  The port number (1-65535)
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <FormField
          control={form.control}
          name="channels"
          render={() => (
            <FormItem>
              <div className="mb-4">
                <FormLabel className="text-base form-label">Channels</FormLabel>
                <FormDescription className="text-gray-400">
                  Select the channels this gateway will support
                </FormDescription>
              </div>
              <div className="space-y-2">
                {(["api", "cli", "mcp"] as const).map((channel) => (
                  <FormField
                    key={channel}
                    control={form.control}
                    name="channels"
                    render={({ field }) => {
                      return (
                        <FormItem
                          key={channel}
                          className="flex flex-row items-start space-x-3 space-y-0"
                        >
                          <FormControl>
                            <Checkbox
                              checked={field.value?.includes(channel)}
                              onCheckedChange={(checked) => {
                                return checked
                                  ? field.onChange([...field.value, channel])
                                  : field.onChange(
                                      field.value?.filter(
                                        (value) => value !== channel
                                      )
                                    );
                              }}
                            />
                          </FormControl>
                          <div className="space-y-1 leading-none">
                            <FormLabel className="font-normal text-gray-300">
                              {channel.toUpperCase()}
                            </FormLabel>
                            <FormDescription className="text-xs text-gray-400">
                              {channel === "api" && "REST API endpoints"}
                              {channel === "cli" && "Command-line interface"}
                              {channel === "mcp" && "Model Context Protocol"}
                            </FormDescription>
                          </div>
                        </FormItem>
                      );
                    }}
                  />
                ))}
              </div>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="form-label">
                Description (Optional)
              </FormLabel>
              <FormControl>
                <Textarea
                  placeholder="Enter a description for this gateway..."
                  className="form-textarea"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="tags"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="form-label">Tags (Optional)</FormLabel>
              <FormControl>
                <Input
                  placeholder="api, production, v2"
                  {...field}
                  className="form-input"
                />
              </FormControl>
              <FormDescription className="text-gray-400">
                Comma-separated list of tags
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        {!hideButtons && (
          <div className="flex gap-3 mt-6 pt-4 border-t border-gray-700">
            <button
              type="button"
              onClick={onCancel}
              className="flex-1 px-4 py-2 bg-gray-700 text-white rounded-md hover:bg-gray-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <div className="flex items-center justify-center gap-2">
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Saving...
                </div>
              ) : gateway ? (
                "Update Gateway"
              ) : (
                "Create Gateway"
              )}
            </button>
          </div>
        )}
      </form>
    </Form>
  );
};
