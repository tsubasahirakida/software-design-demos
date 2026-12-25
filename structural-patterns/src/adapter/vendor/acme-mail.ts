// 外のメール送信ライブラリのつもりの、デモ用の偽物。自分では直せない
export type AcmeRequest = {
  recipients: string[]
  subject: string
  body: string
}

export type AcmeResponse = { status: 'queued' | 'refused'; code: number }

export class AcmeMailClient {
  readonly requests: AcmeRequest[] = []

  deliver(request: AcmeRequest): AcmeResponse {
    this.requests.push(request)
    // 失敗は例外ではなく、戻り値の status で知らせる
    return request.recipients.every((address) => address.includes('@'))
      ? { status: 'queued', code: 0 }
      : { status: 'refused', code: 42 }
  }
}
