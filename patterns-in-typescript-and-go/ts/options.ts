// Builder に当たるもの：省略できる設定は、オブジェクトと既定値で渡す
export type ClientOptions = {
  attempts?: number
  prefix?: string
}

export function createClientConfig({
  attempts = 1,
  prefix = '',
}: ClientOptions = {}) {
  return { attempts, prefix }
}
