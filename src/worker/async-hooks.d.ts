// L'unico pezzo di Node che usa il Worker, acceso dalla data di compatibilità di wrangler.jsonc: qui i soli metodi usati,
// senza i tipi di Node in tutto il progetto (change rifiniture-backend).
declare module 'node:async_hooks' {
  export class AsyncLocalStorage<T> {
    run<R>(store: T, callback: () => R): R;
    getStore(): T | undefined;
  }
}
