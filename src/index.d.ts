// Tipi del Worker storico (src/index.js), usato come fallback durante la migrazione.
declare const worker: {
  fetch(req: Request, env: Env): Promise<Response>;
};
export default worker;
