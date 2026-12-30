import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

/**
 * 환경 변수가 없으면 null → 앱은 로컬 저장 모드로 동작한다.
 * 클라이언트에는 anon(public) 키만 사용한다. 데이터 보호는 Row Level Security 가 담당한다.
 */
export const supabase: SupabaseClient | null = url && anonKey ? createClient(url, anonKey) : null
export const isCloud = !!supabase
export const IMAGE_BUCKET = 'bookmart-images'
