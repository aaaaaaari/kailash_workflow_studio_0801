import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, RefreshCw, Server, X } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import toast from "react-hot-toast";
import { GatewayList } from "@/components/gateway/GatewayList";
import { GatewayForm } from "@/components/gateway/GatewayForm";
import { useGatewayStore } from "@/store/gatewayStore";
import { gatewayApi } from "@/services/gatewayApi";
import type {
  Gateway,
  GatewayCreateRequest,
  GatewayEnvironment,
  GatewayStatus,
} from "@/types/gateway";

export const GatewayManagement: React.FC = () => {
  const navigate = useNavigate();
  const {
    gateways,
    loading,
    setGateways,
    setLoading,
    setError,
    updateGateway,
    removeGateway,
  } = useGatewayStore();

  const [searchQuery, setSearchQuery] = useState("");
  const [environmentFilter, setEnvironmentFilter] = useState<
    GatewayEnvironment | "all"
  >("all");
  const [statusFilter, setStatusFilter] = useState<GatewayStatus | "all">(
    "all"
  );
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedGateway, setSelectedGateway] = useState<Gateway | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    fetchGateways();
  }, []);

  const fetchGateways = async () => {
    try {
      setLoading(true);
      const response = await gatewayApi.listGateways({
        environment:
          environmentFilter !== "all" ? environmentFilter : undefined,
        status: statusFilter !== "all" ? statusFilter : undefined,
        search: searchQuery || undefined,
      });
      setGateways(response.gateways);
    } catch (error) {
      console.error("Failed to fetch gateways:", error);
      toast.error("Failed to load gateways. Please try again.");
      setError("Failed to load gateways");
    } finally {
      setLoading(false);
    }
  };

  const handleCreateGateway = async (data: GatewayCreateRequest) => {
    try {
      setIsSubmitting(true);
      const gateway = await gatewayApi.createGateway(data);
      setGateways([...gateways, gateway]);
      setIsCreateDialogOpen(false);
      toast.success(`Gateway "${gateway.name}" created successfully.`);
    } catch (error) {
      console.error("Failed to create gateway:", error);
      toast.error("Failed to create gateway. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateGateway = async (data: GatewayCreateRequest) => {
    if (!selectedGateway) return;

    try {
      setIsSubmitting(true);
      const updated = await gatewayApi.updateGateway(selectedGateway.id, data);
      updateGateway(selectedGateway.id, updated);
      setIsEditDialogOpen(false);
      toast.success(`Gateway "${updated.name}" updated successfully.`);
    } catch (error) {
      console.error("Failed to update gateway:", error);
      toast.error("Failed to update gateway. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStartGateway = async (gateway: Gateway) => {
    try {
      const updated = await gatewayApi.startGateway(gateway.id);
      updateGateway(gateway.id, updated);
      toast.success(`Gateway "${gateway.name}" is starting.`);
    } catch (error) {
      console.error("Failed to start gateway:", error);
      toast.error("Failed to start gateway. Please try again.");
    }
  };

  const handleStopGateway = async (gateway: Gateway) => {
    try {
      const updated = await gatewayApi.stopGateway(gateway.id);
      updateGateway(gateway.id, updated);
      toast.success(`Gateway "${gateway.name}" is stopping.`);
    } catch (error) {
      console.error("Failed to stop gateway:", error);
      toast.error("Failed to stop gateway. Please try again.");
    }
  };

  const handleDeleteGateway = async () => {
    if (!selectedGateway) return;

    try {
      await gatewayApi.deleteGateway(selectedGateway.id);
      removeGateway(selectedGateway.id);
      setIsDeleteDialogOpen(false);
      toast.success(`Gateway "${selectedGateway.name}" deleted successfully.`);
    } catch (error) {
      console.error("Failed to delete gateway:", error);
      toast.error("Failed to delete gateway. Please try again.");
    }
  };

  const filteredGateways = gateways.filter((gateway) => {
    const matchesSearch =
      !searchQuery ||
      gateway.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      gateway.host.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesEnvironment =
      environmentFilter === "all" || gateway.environment === environmentFilter;
    const matchesStatus =
      statusFilter === "all" || gateway.status === statusFilter;

    return matchesSearch && matchesEnvironment && matchesStatus;
  });

  return (
    <div className="h-full text-white p-8 overflow-hidden">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:justify-between lg:items-center gap-4 mb-2 sm:mb-0">
        <div>
          <h1 className="text-3xl font-bold mb-2">Your Gateways</h1>
          <p className="text-gray-400">View and manage gateways</p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2 justify-end w-[50%]">
          <input
            type="text"
            placeholder="Search gateways..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="node-search max-w-sm"
          />
          <Select
            value={environmentFilter}
            onValueChange={(value) =>
              setEnvironmentFilter(value as GatewayEnvironment | "all")
            }
          >
            <SelectTrigger className="w-[180px] border-[#444] bg-[#333] text-white">
              <SelectValue placeholder="Environment" />
            </SelectTrigger>
            <SelectContent className="border-[#444] text-white">
              <SelectItem value="all">All Environments</SelectItem>
              <SelectItem value="development">Development</SelectItem>
              <SelectItem value="staging">Staging</SelectItem>
              <SelectItem value="production">Production</SelectItem>
            </SelectContent>
          </Select>
          <Select
            value={statusFilter}
            onValueChange={(value) =>
              setStatusFilter(value as GatewayStatus | "all")
            }
          >
            <SelectTrigger className="w-[180px] border-[#444] bg-[#333] text-white">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent className="border-[#444] text-white">
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="inactive">Inactive</SelectItem>
              <SelectItem value="starting">Starting</SelectItem>
              <SelectItem value="stopping">Stopping</SelectItem>
              <SelectItem value="error">Error</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:justify-end">
        <button className="btn" onClick={fetchGateways} disabled={loading}>
          <RefreshCw className="h-4 w-4" />
          Refresh
        </button>
        <button
          className="btn btn-primary"
          onClick={() => setIsCreateDialogOpen(true)}
        >
          <Plus className="h-4 w-4" />
          New Gateway
        </button>
      </div>

      <div className="flex-1 overflow-auto p-6">
        {loading ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-muted-foreground">Loading gateways...</div>
          </div>
        ) : filteredGateways.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <Server className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium">No gateways found</h3>
            <p className="text-muted-foreground mt-2">
              {searchQuery ||
              environmentFilter !== "all" ||
              statusFilter !== "all"
                ? "Try adjusting your filters"
                : "Create your first gateway to get started"}
            </p>
            {!searchQuery &&
              environmentFilter === "all" &&
              statusFilter === "all" && (
                <button
                  className="btn btn-primary mt-4"
                  onClick={() => setIsCreateDialogOpen(true)}
                >
                  <Plus className="h-4 w-4" />
                  New Gateway
                </button>
              )}
          </div>
        ) : (
          <GatewayList
            gateways={filteredGateways}
            onStart={handleStartGateway}
            onStop={handleStopGateway}
            onEdit={(gateway) => {
              setSelectedGateway(gateway);
              setIsEditDialogOpen(true);
            }}
            onDelete={(gateway) => {
              setSelectedGateway(gateway);
              setIsDeleteDialogOpen(true);
            }}
            onViewHealth={(gateway) => navigate(`/gateways/${gateway.id}`)}
            onSelect={(gateway) => navigate(`/gateways/${gateway.id}`)}
          />
        )}
      </div>

      {/* Create Gateway Dialog */}
      {isCreateDialogOpen && (
        <div className="modal-overlay">
          <div className="template-modal">
            {/* Header */}
            <div className="modal-header">
              <h2 className="modal-title">Create New Gateway</h2>
              <button
                onClick={() => !isSubmitting && setIsCreateDialogOpen(false)}
                className="modal-close-btn"
                disabled={isSubmitting}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content */}
            <div className="modal-content">
              <div className="flex-1 overflow-y-auto gateway-modal-scroll">
                <div className="py-8 pr-4">
                  <GatewayForm
                    onSubmit={handleCreateGateway}
                    onCancel={() => setIsCreateDialogOpen(false)}
                    isSubmitting={isSubmitting}
                    hideButtons={true}
                    formId="create-gateway-form"
                  />
                </div>
              </div>

              {/* Fixed buttons at bottom */}
              <div className="flex justify-end gap-3 pt-4 border-t border-gray-700">
                <button
                  type="button"
                  onClick={() => setIsCreateDialogOpen(false)}
                  className="btn"
                  disabled={isSubmitting}
                >
                  Cancel
                </button>
                <button
                  form="create-gateway-form"
                  type="submit"
                  className="btn btn-primary"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <div className="flex items-center justify-center gap-2">
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Saving...
                    </div>
                  ) : (
                    "Create Gateway"
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Gateway Dialog */}
      {isEditDialogOpen && selectedGateway && (
        <div className="modal-overlay">
          <div className="template-modal">
            {/* Header */}
            <div className="modal-header">
              <h2 className="modal-title">Edit Gateway</h2>
              <button
                onClick={() => !isSubmitting && setIsEditDialogOpen(false)}
                className="modal-close-btn"
                disabled={isSubmitting}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content */}
            <div className="modal-content">
              <div className="flex-1 overflow-y-auto gateway-modal-scroll">
                <div className="py-8 pr-4">
                  <GatewayForm
                    gateway={selectedGateway}
                    onSubmit={handleUpdateGateway}
                    onCancel={() => setIsEditDialogOpen(false)}
                    isSubmitting={isSubmitting}
                    hideButtons={true}
                    formId="edit-gateway-form"
                  />
                </div>
              </div>

              {/* Fixed buttons at bottom */}
              <div className="flex justify-end gap-3 pt-4 border-t border-gray-700">
                <button
                  type="button"
                  onClick={() => setIsEditDialogOpen(false)}
                  className="btn"
                  disabled={isSubmitting}
                >
                  Cancel
                </button>
                <button
                  form="edit-gateway-form"
                  type="submit"
                  className="btn btn-primary"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <div className="flex items-center justify-center gap-2">
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Saving...
                    </div>
                  ) : (
                    "Update Gateway"
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      <AlertDialog
        open={isDeleteDialogOpen}
        onOpenChange={setIsDeleteDialogOpen}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete the gateway "{selectedGateway?.name}
              ". This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteGateway}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};
