export const consoleNotifier = {
  send: (to: string, message: string) =>
    console.log(`[通知] ${to}へ: ${message}`),
}
