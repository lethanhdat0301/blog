// Cảnh giữ chỗ — sẽ được thay bằng mô phỏng thật.
Sim.register("cs329z/tool-use-mcp", {
  entities: [{ id: "wip", shape: "slab", at: [0, 0, 0], props: { w: 4, d: 3, sideLabel: "Đang biên soạn" } }],
  steps: [{}],
});
