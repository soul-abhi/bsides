module.exports = (ctx) => {
  let file = "";
  if (ctx) {
    file = ctx.file || ctx.opts?.from || ctx.from || "";
  }
  const isCSSModule = String(file).includes(".module.css");
  return {
    plugins: isCSSModule ? {} : { "@tailwindcss/postcss": {} },
  };
};
