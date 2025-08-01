// Test script to verify connection processing with dot notation
const testConnections = [
  {
    source: "youtube_content_generator",
    target: "linkedin_post_generator",
    source_output: "body.query",
    target_input: "input",
  },
  {
    source: "linkedin_post_generator",
    target: "end_node",
    source_output: "result.response",
    target_input: "input",
  },
];

// Simulate the connection processing logic
function processConnection(conn, index) {
  console.log(`Processing connection ${index}:`, conn);
  console.log(`Connection ${index} full data:`, JSON.stringify(conn, null, 2));

  if (!conn) {
    console.warn("Invalid connection data:", conn);
    return null;
  }

  // Handle different connection formats
  const sourceId =
    conn.source || conn.source_node || conn.from || conn.from_node;
  const targetId = conn.target || conn.target_node || conn.to || conn.to_node;

  // Handle source and target handles - prioritize the correct fields
  let sourceHandle =
    conn.source_output || conn.sourceHandle || conn.from_output || "output";
  let targetHandle =
    conn.target_input || conn.targetHandle || conn.to_input || "input";

  // Clean up handle IDs - remove any dot notation and use simple identifiers
  if (sourceHandle && sourceHandle.includes(".")) {
    const parts = sourceHandle.split(".");
    sourceHandle = parts[parts.length - 1] || "output";
    console.log(
      `Cleaned source handle from "${conn.source_output}" to "${sourceHandle}"`
    );
  }

  if (targetHandle && targetHandle.includes(".")) {
    const parts = targetHandle.split(".");
    targetHandle = parts[parts.length - 1] || "input";
    console.log(
      `Cleaned target handle from "${conn.target_input}" to "${targetHandle}"`
    );
  }

  // Map cleaned handles to standard handles that KailashNode expects
  // Most nodes use "output" for source and "input" for target
  if (sourceHandle && sourceHandle !== "output" && sourceHandle !== "input") {
    // For non-standard source handles, map to "output" (the default output handle)
    console.log(`Mapping source handle from "${sourceHandle}" to "output"`);
    sourceHandle = "output";
  }

  if (targetHandle && targetHandle !== "input" && targetHandle !== "output") {
    // For non-standard target handles, map to "input" (the default input handle)
    console.log(`Mapping target handle from "${targetHandle}" to "input"`);
    targetHandle = "input";
  }

  return {
    sourceId,
    targetId,
    sourceHandle,
    targetHandle,
    originalSourceOutput: conn.source_output,
    originalTargetInput: conn.target_input,
  };
}

console.log("Testing connection processing...");
testConnections.forEach((conn, index) => {
  const result = processConnection(conn, index);
  console.log(`Result for connection ${index}:`, result);
  console.log("---");
});
