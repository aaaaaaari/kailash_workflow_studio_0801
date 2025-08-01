import React, { useState } from "react";
import { Settings, Edit, Trash2, FileText } from "lucide-react";
import { HeaderButton } from "./HeaderButton";

interface SettingsDropdownProps {
  onRename: () => void;
  onDelete: () => void;
  onEditDescription: () => void;
  disabled?: boolean;
}

export const SettingsDropdown: React.FC<SettingsDropdownProps> = ({
  onRename,
  onDelete,
  onEditDescription,
  disabled = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);

  const handleRename = () => {
    setIsOpen(false);
    onRename();
  };

  const handleDelete = () => {
    setIsOpen(false);
    onDelete();
  };

  const handleEditDescription = () => {
    setIsOpen(false);
    onEditDescription();
  };

  return (
    <div className="relative">
      <HeaderButton
        icon={Settings}
        onClick={() => setIsOpen(!isOpen)}
        disabled={disabled}
      >
        Settings
      </HeaderButton>

      {isOpen && (
        <div className="dropdown-menu" style={{ right: 0, left: "auto" }}>
          <button className="dropdown-item" onClick={handleRename}>
            <Edit className="w-4 h-4" />
            Rename Workflow
          </button>
          <button className="dropdown-item" onClick={handleEditDescription}>
            <FileText className="w-4 h-4" />
            Edit Description
          </button>
          <button
            className="dropdown-item text-red-400 hover:text-red-300"
            onClick={handleDelete}
          >
            <Trash2 className="w-4 h-4" />
            Delete Workflow
          </button>
        </div>
      )}

      {/* Click outside to close dropdown */}
      {isOpen && (
        <div className="fixed inset-0 z-10" onClick={() => setIsOpen(false)} />
      )}
    </div>
  );
};
