declare module 'playwright' {
  export interface BrowserContext {
    pages(): Page[];
    newPage(): Promise<Page>;
    close(): Promise<void>;
  }
  export interface Page {
    goto(url: string, options?: { timeout?: number; waitUntil?: 'load' | 'domcontentloaded' | 'networkidle' }): Promise<unknown>;
    click(selector: string, options?: { timeout?: number }): Promise<void>;
    fill(selector: string, value: string, options?: { timeout?: number }): Promise<void>;
    $(selector: string): Promise<ElementHandle | null>;
    waitForLoadState(state?: string): Promise<void>;
  }
  export interface ElementHandle {
    textContent(): Promise<string | null>;
  }
  export const chromium: {
    launchPersistentContext(
      path: string,
      options?: { headless?: boolean; viewport?: { width: number; height: number }; channel?: string }
    ): Promise<BrowserContext>;
  };
}
