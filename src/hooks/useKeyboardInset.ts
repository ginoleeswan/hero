/** How much of the bottom of the page the keyboard covers. In the app the sheet is lifted
 *  by KeyboardAvoidingView, so this is only for the web (useKeyboardInset.web.ts). */
export function useKeyboardInset(_on: boolean): number {
  return 0;
}
