import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Switch } from '@/components/ui/switch';
import { workflowApiService } from '@/services/workflowApi';
import type { Gateway, GatewayChannel } from '@/types/gateway';
import type { WorkflowResponse } from '@/types/workflowTypes';

const registrationSchema = z.object({
  workflow_id: z.string().min(1, 'Please select a workflow'),
  channels: z.array(z.enum(['api', 'cli', 'mcp'])).min(1, 'Select at least one channel'),
  endpoint_path: z.string().optional(),
  authentication_required: z.boolean(),
  rate_limit: z.number().min(0).optional(),
});

type RegistrationFormValues = z.infer<typeof registrationSchema>;

interface WorkflowRegistrationProps {
  gateway: Gateway;
  isOpen: boolean;
  onClose: () => void;
  onRegister: (data: {
    workflow_id: string;
    channels: GatewayChannel[];
    endpoint_path?: string;
    authentication_required: boolean;
    rate_limit?: number;
  }) => void;
}

export const WorkflowRegistration: React.FC<WorkflowRegistrationProps> = ({
  gateway,
  isOpen,
  onClose,
  onRegister,
}) => {
  const [workflows, setWorkflows] = useState<WorkflowResponse[]>([]);
  const [loading, setLoading] = useState(false);

  const form = useForm<RegistrationFormValues>({
    resolver: zodResolver(registrationSchema),
    defaultValues: {
      workflow_id: '',
      channels: gateway.channels,
      endpoint_path: '',
      authentication_required: true,
      rate_limit: undefined,
    },
  });

  useEffect(() => {
    const fetchWorkflows = async () => {
      try {
        setLoading(true);
        const response = await workflowApiService.listWorkflows();
        setWorkflows(response.workflows || []);
      } catch (error) {
        console.error('Failed to fetch workflows:', error);
      } finally {
        setLoading(false);
      }
    };

    if (isOpen) {
      fetchWorkflows();
    }
  }, [isOpen]);

  const handleSubmit = (values: RegistrationFormValues) => {
    onRegister({
      workflow_id: values.workflow_id,
      channels: values.channels,
      endpoint_path: values.endpoint_path,
      authentication_required: values.authentication_required,
      rate_limit: values.rate_limit,
    });
    form.reset();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Register Workflow to Gateway</DialogTitle>
          <DialogDescription>
            Select a workflow to register to {gateway.name}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
            <FormField
              control={form.control}
              name="workflow_id"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Workflow</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder={loading ? "Loading workflows..." : "Select a workflow"} />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {workflows.map((workflow) => (
                        <SelectItem key={workflow.id} value={workflow.id}>
                          {workflow.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormDescription>
                    Choose the workflow to expose through this gateway
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="channels"
              render={() => (
                <FormItem>
                  <div className="mb-4">
                    <FormLabel className="text-base">Channels</FormLabel>
                    <FormDescription>
                      Select which channels this workflow will be available through
                    </FormDescription>
                  </div>
                  <div className="space-y-2">
                    {gateway.channels.map((channel) => (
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
                                          field.value?.filter((value) => value !== channel)
                                        );
                                  }}
                                />
                              </FormControl>
                              <div className="space-y-1 leading-none">
                                <FormLabel className="font-normal">
                                  {channel.toUpperCase()}
                                </FormLabel>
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
              name="endpoint_path"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Custom Endpoint Path (Optional)</FormLabel>
                  <FormControl>
                    <Input placeholder="/api/v1/my-workflow" {...field} />
                  </FormControl>
                  <FormDescription>
                    Leave empty to use the default path based on workflow name
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="authentication_required"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                  <div className="space-y-0.5">
                    <FormLabel className="text-base">
                      Require Authentication
                    </FormLabel>
                    <FormDescription>
                      Users must authenticate to access this workflow
                    </FormDescription>
                  </div>
                  <FormControl>
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="rate_limit"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Rate Limit (Optional)</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      placeholder="100"
                      {...field}
                      onChange={(e) => {
                        const value = e.target.value ? parseInt(e.target.value, 10) : undefined;
                        field.onChange(value);
                      }}
                    />
                  </FormControl>
                  <FormDescription>
                    Maximum requests per minute (leave empty for no limit)
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex justify-end space-x-2">
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit">
                Register Workflow
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};