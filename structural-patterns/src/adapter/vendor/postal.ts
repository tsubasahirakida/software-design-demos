// 乗り換え先のつもりの、デモ用の偽物。引数の形も失敗の知らせ方も違う
export type PostalMessage = { to: string; text: string }

export class PostalError extends Error {}

export function createPostal() {
  const messages: PostalMessage[] = []
  return {
    messages,
    post(message: PostalMessage): void {
      if (!message.to.includes('@')) throw new PostalError('宛先が不正です')
      messages.push(message)
    },
  }
}
