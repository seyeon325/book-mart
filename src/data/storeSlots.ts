/**
 * 편의점 일러스트(1200×700) 안에서 캐릭터가 설 수 있는 자리.
 * x: 가로 중심, y: 발이 닿는 선, w: 캐릭터 너비.
 * 2차 '자유 꾸미기'에서는 StoreSettings.placements 로 캐릭터↔자리를 바꾼다.
 */
export interface Slot { x: number; y: number; w: number; zone: 'shelf' | 'fridge' | 'warmer' | 'crate' }

export const SLOTS: Record<string, Slot> = {
  // 진열대 1단 (간편식)
  s1a: { x: 362, y: 282, w: 80, zone: 'shelf' },
  s1b: { x: 458, y: 282, w: 80, zone: 'shelf' },
  s1c: { x: 554, y: 282, w: 80, zone: 'shelf' },
  s1d: { x: 650, y: 282, w: 80, zone: 'shelf' },
  // 진열대 2단 (디저트)
  s2a: { x: 362, y: 396, w: 80, zone: 'shelf' },
  s2b: { x: 458, y: 396, w: 80, zone: 'shelf' },
  s2c: { x: 554, y: 396, w: 80, zone: 'shelf' },
  s2d: { x: 650, y: 396, w: 80, zone: 'shelf' },
  // 진열대 3단 (스낵)
  s3a: { x: 362, y: 508, w: 80, zone: 'shelf' },
  s3b: { x: 458, y: 508, w: 80, zone: 'shelf' },
  // 냉장고 (음료)
  f1a: { x: 797, y: 296, w: 72, zone: 'fridge' },
  f1b: { x: 883, y: 296, w: 72, zone: 'fridge' },
  f2a: { x: 797, y: 392, w: 72, zone: 'fridge' },
  f2b: { x: 883, y: 392, w: 72, zone: 'fridge' },
  // 온장고 (따뜻한 간식)
  w1a: { x: 994, y: 331, w: 60, zone: 'warmer' },
  w1b: { x: 1066, y: 331, w: 60, zone: 'warmer' },
  w2a: { x: 994, y: 397, w: 60, zone: 'warmer' },
  w2b: { x: 1066, y: 397, w: 60, zone: 'warmer' },
  // 과일 상자
  c1a: { x: 118, y: 452, w: 80, zone: 'crate' },
  c1b: { x: 212, y: 452, w: 80, zone: 'crate' },
}
