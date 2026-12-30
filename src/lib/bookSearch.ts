export interface BookHit {
  title: string
  author: string
  publisher: string
  publishedDate: string
  isbn: string
  totalPages: number
  genre: string
  coverUrl: string
}

const isIsbn = (q: string) => /^[\d-]{10,17}[xX]?$/.test(q.trim())

async function getJson(url: string) {
  const ctrl = new AbortController()
  const t = setTimeout(() => ctrl.abort(), 8000)
  try {
    const res = await fetch(url, { signal: ctrl.signal })
    if (!res.ok) throw new Error(String(res.status))
    return await res.json()
  } finally {
    clearTimeout(t)
  }
}

async function googleBooks(q: string): Promise<BookHit[]> {
  const query = isIsbn(q) ? `isbn:${q.replace(/-/g, '')}` : q
  // 키 없이도 동작하지만 공용 한도가 자주 소진된다. VITE_GOOGLE_BOOKS_KEY 를 넣으면 한국어 책 검색이 안정적이다.
  const key = import.meta.env.VITE_GOOGLE_BOOKS_KEY as string | undefined
  const json = await getJson(`https://www.googleapis.com/books/v1/volumes?maxResults=12&q=${encodeURIComponent(query)}${key ? `&key=${key}` : ''}`)
  return (json.items ?? []).map((it: any): BookHit => {
    const v = it.volumeInfo ?? {}
    const ids: any[] = v.industryIdentifiers ?? []
    const isbn = ids.find((i) => i.type === 'ISBN_13')?.identifier ?? ids.find((i) => i.type === 'ISBN_10')?.identifier ?? ''
    return {
      title: [v.title, v.subtitle].filter(Boolean).join(' — '),
      author: (v.authors ?? []).join(', '),
      publisher: v.publisher ?? '',
      publishedDate: v.publishedDate ?? '',
      isbn,
      totalPages: v.pageCount ?? 0,
      genre: (v.categories ?? [])[0] ?? '',
      coverUrl: (v.imageLinks?.thumbnail ?? v.imageLinks?.smallThumbnail ?? '').replace(/^http:/, 'https:').replace('&edge=curl', ''),
    }
  })
}

async function openLibrary(q: string): Promise<BookHit[]> {
  const param = isIsbn(q) ? `isbn=${q.replace(/-/g, '')}` : `q=${encodeURIComponent(q)}`
  const json = await getJson(`https://openlibrary.org/search.json?limit=12&fields=title,author_name,publisher,first_publish_year,isbn,number_of_pages_median,cover_i,subject&${param}`)
  return (json.docs ?? []).map((d: any): BookHit => ({
    title: d.title ?? '',
    author: (d.author_name ?? []).join(', '),
    publisher: (d.publisher ?? [])[0] ?? '',
    publishedDate: d.first_publish_year ? String(d.first_publish_year) : '',
    isbn: (d.isbn ?? []).find((x: string) => x.length === 13) ?? (d.isbn ?? [])[0] ?? '',
    totalPages: d.number_of_pages_median ?? 0,
    genre: '',
    coverUrl: d.cover_i ? `https://covers.openlibrary.org/b/id/${d.cover_i}-M.jpg` : '',
  }))
}

/** 제목 또는 ISBN 으로 책을 찾는다. 두 곳 모두 실패하면 오류를 던지고, 화면은 직접 입력으로 안내한다. */
export async function searchBooks(q: string): Promise<BookHit[]> {
  const query = q.trim()
  if (!query) return []
  try {
    const hits = await googleBooks(query)
    if (hits.length) return hits
  } catch { /* 다음 검색처로 */ }
  return await openLibrary(query)
}
