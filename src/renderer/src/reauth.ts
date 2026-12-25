type ReauthHandler = (connectionId: string) => Promise<boolean>

let handler: ReauthHandler | null = null

export function setReauthHandler(next: ReauthHandler | null): void {
  handler = next
}

export function requestSshReauth(connectionId: string): Promise<boolean> {
  return handler ? handler(connectionId) : Promise.resolve(false)
}
