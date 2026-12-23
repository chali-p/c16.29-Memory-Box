import type { AccessoryOption, BearOutfitSelection, FestivalConfig } from '../types';

export type WardrobeCategory = 'hat' | 'face' | 'top' | 'neck' | 'prop';

export const WARDROBE_TABS: { id: WardrobeCategory; labelTh: string }[] = [
  { id: 'hat', labelTh: 'หมวก' },
  { id: 'face', labelTh: 'แว่น/แก้ม' },
  { id: 'top', labelTh: 'ชุด' },
  { id: 'neck', labelTh: 'คอ' },
  { id: 'prop', labelTh: 'ของถือ' },
];

export const ALL_HATS: AccessoryOption[] = [
  { id: 'santa', labelTh: 'หมวกซานต้า', swatch: '#B84A4A' },
  { id: 'antlers', labelTh: 'เขากวาง', swatch: '#8B6242' },
  { id: 'beanie', labelTh: 'ไหมพรม', swatch: '#2B5B45' },
  { id: 'bunny_ears', labelTh: 'หูกระต่าย', swatch: '#F4DFDF' },
  { id: 'ribbon_head', labelTh: 'โบว์ใหญ่', swatch: '#E28C9A' },
  { id: 'beret', labelTh: 'เบเร่ต์', swatch: '#C46476' },
  { id: 'crown', labelTh: 'มงกุฎทอง', swatch: '#D6AE52' },
  { id: 'pearl_crown', labelTh: 'มงกุฎมุก', swatch: '#B9D3EE' },
  { id: 'party_hat', labelTh: 'หมวกปาร์ตี้', swatch: '#D47B86' },
  { id: 'heart_band', labelTh: 'คาดหัวใจ', swatch: '#E88B9C' },
  { id: 'flower_clip', labelTh: 'กิ๊บดอกไม้', swatch: '#FFF7E8' },
  { id: 'sun_hat', labelTh: 'หมวกสาน', swatch: '#D6B985' },
  { id: 'halo', labelTh: 'วงแหวนดาว', swatch: '#F2CF66' },
  { id: 'cny_cap', labelTh: 'หมวกจีน', swatch: '#9E2A2B' },
  { id: 'witch', labelTh: 'หมวกแม่มด', swatch: '#3B2F42' },
  { id: 'grad_cap', labelTh: 'หมวกบัณฑิต', swatch: '#23322D' },
  { id: 'none', labelTh: 'ไม่ใส่', swatch: '#EAE3D8' },
];

export const ALL_FACES: AccessoryOption[] = [
  { id: 'none', labelTh: 'ธรรมชาติ', swatch: '#EAE3D8' },
  { id: 'round_glasses', labelTh: 'แว่นกลมทอง', swatch: '#C9A45C' },
  { id: 'heart_glasses', labelTh: 'แว่นหัวใจ', swatch: '#E58E9E' },
  { id: 'sunglasses', labelTh: 'แว่นกันแดด', swatch: '#3A312C' },
  { id: 'star_cheeks', labelTh: 'แก้มดาว', swatch: '#F2CF66' },
  { id: 'heart_cheeks', labelTh: 'แก้มหัวใจ', swatch: '#E68A99' },
  { id: 'bandaid', labelTh: 'พลาสเตอร์', swatch: '#F0D5BE' },
  { id: 'monocle', labelTh: 'แว่นตาเดียว', swatch: '#B89448' },
];

export const ALL_TOPS: AccessoryOption[] = [
  { id: 'none', labelTh: 'ไม่ใส่ชุด', swatch: '#EAE3D8' },
  { id: 'knit_sweater', labelTh: 'สเวตเตอร์', swatch: '#B84A4A' },
  { id: 'forest_sweater', labelTh: 'สเวตเตอร์เขียว', swatch: '#244E3B' },
  { id: 'cream_cardigan', labelTh: 'คาร์ดิแกน', swatch: '#EFE6D8' },
  { id: 'overalls', labelTh: 'เอี๊ยมยีนส์', swatch: '#5B7C99' },
  { id: 'pink_dress', labelTh: 'ชุดกระโปรง', swatch: '#E8A5B2' },
  { id: 'velvet_cape', labelTh: 'ผ้าคลุมไหล่', swatch: '#8E3642' },
  { id: 'vest', labelTh: 'เสื้อกั๊ก', swatch: '#4B5B6E' },
  { id: 'thai_sabai', labelTh: 'สไบไทย', swatch: '#DFC178' },
  { id: 'apron', labelTh: 'ผ้ากันเปื้อน', swatch: '#D6B89C' },
];

export const ALL_NECKS: AccessoryOption[] = [
  { id: 'red_scarf', labelTh: 'ผ้าพันคอแดง', swatch: '#B84A4A' },
  { id: 'green_scarf', labelTh: 'ผ้าพันคอเขียว', swatch: '#244E3B' },
  { id: 'cream_scarf', labelTh: 'ผ้าพันคอครีม', swatch: '#EFE6D8' },
  { id: 'navy_scarf', labelTh: 'ผ้าพันคอกรม', swatch: '#32465E' },
  { id: 'orange_scarf', labelTh: 'ผ้าพันคอส้ม', swatch: '#C9703B' },
  { id: 'gold_bow', labelTh: 'โบว์ทอง', swatch: '#C9A45C' },
  { id: 'pink_bow', labelTh: 'โบว์ชมพู', swatch: '#E58E9E' },
  { id: 'blue_bow', labelTh: 'โบว์ฟ้า', swatch: '#7CA8D1' },
  { id: 'bell_collar', labelTh: 'ปลอกคอกระดิ่ง', swatch: '#D9A84E' },
  { id: 'pearl', labelTh: 'สร้อยมุก', swatch: '#F8F4EC' },
  { id: 'jasmine_garland', labelTh: 'มาลัยมะลิ', swatch: '#7CB0E0' },
  { id: 'canna_garland', labelTh: 'มาลัยเหลือง', swatch: '#E5C665' },
  { id: 'flower_lei', labelTh: 'พวงมาลัย', swatch: '#F29CA8' },
  { id: 'none', labelTh: 'ไม่ใส่', swatch: '#EAE3D8' },
];

export const ALL_PROPS: AccessoryOption[] = [
  { id: 'candy_cane', labelTh: 'ลูกกวาด', swatch: '#C94D4D' },
  { id: 'cocoa', labelTh: 'โกโก้ร้อน', swatch: '#7D543D' },
  { id: 'mini_gift', labelTh: 'กล่องของขวัญ', swatch: '#B84A4A' },
  { id: 'star_wand', labelTh: 'คทาดาว', swatch: '#C9A45C' },
  { id: 'sparkler', labelTh: 'ไฟเย็น', swatch: '#F3CF6A' },
  { id: 'rose', labelTh: 'กุหลาบ', swatch: '#C44D64' },
  { id: 'tulip', labelTh: 'ทิวลิป', swatch: '#E890A4' },
  { id: 'jasmine', labelTh: 'ช่อมะลิ', swatch: '#A3C8EB' },
  { id: 'canna', labelTh: 'พุทธรักษา', swatch: '#E5C665' },
  { id: 'flower_single', labelTh: 'ดอกเดซี่', swatch: '#F6DF98' },
  { id: 'letter', labelTh: 'จดหมาย', swatch: '#F2E7D8' },
  { id: 'heart_balloon', labelTh: 'ลูกโป่งใจ', swatch: '#E88B9C' },
  { id: 'camera', labelTh: 'กล้องฟิล์ม', swatch: '#4B423D' },
  { id: 'coffee_cup', labelTh: 'มัทฉะ/ชา', swatch: '#6F9B74' },
  { id: 'lantern', labelTh: 'โคมไฟ', swatch: '#E6C677' },
  { id: 'angpao', labelTh: 'อั่งเปา', swatch: '#B5302E' },
  { id: 'orange', labelTh: 'ส้มมงคล', swatch: '#E08A3A' },
  { id: 'water_bowl', labelTh: 'ขันเงิน', swatch: '#C0CCD1' },
  { id: 'pumpkin', labelTh: 'ฟักทอง', swatch: '#D67B3E' },
  { id: 'diploma', labelTh: 'ใบปริญญา', swatch: '#F0E6CE' },
  { id: 'none', labelTh: 'ไม่ถือ', swatch: '#EAE3D8' },
];

export function getDefaultTopForFestival(festival: FestivalConfig): string {
  switch (festival.id) {
    case 'christmas':
      return 'forest_sweater';
    case 'valentine':
    case 'birthday':
      return 'pink_dress';
    case 'chinese_new_year':
      return 'velvet_cape';
    case 'loy_krathong':
    case 'songkran':
    case 'mothers_day':
    case 'fathers_day':
      return 'thai_sabai';
    case 'graduation':
    case 'new_year':
    case 'anniversary':
      return 'vest';
    case 'halloween':
      return 'velvet_cape';
    case 'get_well':
    case 'white_day':
      return 'cream_cardigan';
    default:
      return 'overalls';
  }
}

export function getDefaultOutfit(festival: FestivalConfig): BearOutfitSelection {
  return {
    hat: festival.defaultHat,
    face: 'none',
    top: getDefaultTopForFestival(festival),
    neck: festival.defaultNeck,
    prop: festival.defaultProp,
  };
}

/**
 * Returns the full shared wardrobe list for a category, sorting the festival's
 * signature defaults near the top so it is uniform across every festival yet immediately festive.
 */
export function getWardrobeOptions(
  category: WardrobeCategory,
  festival: FestivalConfig,
): AccessoryOption[] {
  const source =
    category === 'hat'
      ? ALL_HATS
      : category === 'face'
        ? ALL_FACES
        : category === 'top'
          ? ALL_TOPS
          : category === 'neck'
            ? ALL_NECKS
            : ALL_PROPS;

  const preferred = new Set<string>();
  if (category === 'hat') {
    preferred.add(festival.defaultHat);
    festival.hats.forEach((h) => preferred.add(h.id));
  } else if (category === 'top') {
    preferred.add(getDefaultTopForFestival(festival));
  } else if (category === 'neck') {
    preferred.add(festival.defaultNeck);
    festival.necks.forEach((n) => preferred.add(n.id));
  } else if (category === 'prop') {
    preferred.add(festival.defaultProp);
    festival.props.forEach((p) => preferred.add(p.id));
  }
  preferred.delete('none');

  const first = source.filter((item) => preferred.has(item.id));
  const rest = source.filter((item) => !preferred.has(item.id) && item.id !== 'none');
  const none = source.filter((item) => item.id === 'none');
  return [...first, ...rest, ...none];
}

export function getRandomOutfit(): BearOutfitSelection {
  const pick = (list: AccessoryOption[], allowNone = true) => {
    const pool = allowNone ? list : list.filter((i) => i.id !== 'none');
    return pool[Math.floor(Math.random() * pool.length)].id;
  };
  return {
    hat: pick(ALL_HATS, false),
    face: pick(ALL_FACES, true),
    top: pick(ALL_TOPS, false),
    neck: pick(ALL_NECKS, true),
    prop: pick(ALL_PROPS, false),
  };
}
