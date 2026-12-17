
module.exports = {
  forbidden: [
    {
      name: "no-circular",
      severity: "error",
      comment: "Evitar dependencias circulares entre archivos.",
      from: {},
      to: {
        circular: true
      }
    }
  ],
  options: {
    doNotFollow: {
      path: "node_modules"
    },
    includeOnly: "^src"
  }
};
