import React from "react";

interface NodeCardProps {
  nodeType: string;
  displayName: string;
  category: string;
  icon?: string;
}

const NodeCard: React.FC<NodeCardProps> = ({ nodeType, displayName, icon }) => {
  const onDragStart = (event: React.DragEvent) => {
    event.dataTransfer.setData("application/reactflow", nodeType);
    event.dataTransfer.effectAllowed = "move";

    // Store the offset from where the user grabbed the card
    const rect = event.currentTarget.getBoundingClientRect();
    const offsetX = event.clientX - rect.left;
    const offsetY = event.clientY - rect.top;
    event.dataTransfer.setData("offsetX", offsetX.toString());
    event.dataTransfer.setData("offsetY", offsetY.toString());
  };

  return (
    <div className="node-card" draggable onDragStart={onDragStart}>
      {icon && <span className="node-card-icon">{icon}</span>}
      <span className="node-card-name">{displayName}</span>
    </div>
  );
};

export default NodeCard;
