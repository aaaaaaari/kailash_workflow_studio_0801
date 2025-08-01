import { EdgeLabelRenderer, BezierEdge } from "@xyflow/react";
import { useWorkflowStore } from "../../store/workflowStore";

export function KailashEdge(props: any) {
  const {
    id,
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
    style,
    markerEnd,
  } = props;
  const { selectedEdgeId } = useWorkflowStore();

  const isSelected = selectedEdgeId === id;

  // Calculate center coordinates for the delete button
  const centerX = (sourceX + targetX) / 2;
  const centerY = (sourceY + targetY) / 2;

  return (
    <>
      <BezierEdge
        id={id}
        sourceX={sourceX}
        sourceY={sourceY}
        targetX={targetX}
        targetY={targetY}
        sourcePosition={sourcePosition}
        targetPosition={targetPosition}
        style={style}
        markerEnd={markerEnd}
      />

      {/* Delete button that appears when edge is selected */}
      {isSelected && (
        <EdgeLabelRenderer>
          <div
            style={{
              position: "absolute",
              transform: `translate(-50%, -50%) translate(${centerX}px, ${centerY}px)`,
              fontSize: 12,
              pointerEvents: "all",
              zIndex: 1000,
            }}
          ></div>
        </EdgeLabelRenderer>
      )}
    </>
  );
}
