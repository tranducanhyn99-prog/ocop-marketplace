// Named local images only. Uploaded files still go through CatalogPhoto's access checks.
export const samplePhotos = {
  hills: 'Vùng nguyên liệu', dau: 'Dâu tây', coffee: 'Cà phê',
  com: 'Cốm', 'banh-da': 'Bánh đa đỏ', 'tra-sen': 'Trà sen', 'me-xung': 'Mè xửng',
  gao: 'Gạo', 'mat-ong': 'Mật ong', 'phu-the': 'Bánh phu thê',
  'thot-not': 'Đường thốt nốt', 'dau-vuon': 'Dâu tây tại vườn',
} as const;

export const photoChoices = ['', ...Object.keys(samplePhotos)] as const;
