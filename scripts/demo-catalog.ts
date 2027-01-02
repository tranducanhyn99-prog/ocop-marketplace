import type { samplePhotos } from '../src/server/sample-photos';

type Photo = keyof typeof samplePhotos;
type Six<T> = readonly [T,T,T,T,T,T];
type Shop = readonly [string, string, string, Photo | Six<Photo>, Six<string>];

// Positions correspond to the existing demo accounts, SKU codes and lot scenarios.
const shops: readonly Shop[] = [
  ['01','Hà Nội','HTX Nông sản Vườn Sông Hồng',['dau-vuon','coffee','mat-ong','dau','com','com'],[
    'Dâu tây đỏ đầu mùa','Cà phê hạt rang mộc','Mật ong hoa nhãn','Dâu tây vườn ven sông','Cốm Hà Nội lá sen','Cốm nếp non cuối vụ']],
  ['31','Hải Phòng','HTX Bánh đa Bến Sông','banh-da',[
    'Bánh đa đỏ Hải Phòng','Bánh đa đỏ sợi to','Bánh đa đỏ phơi nắng','Bánh đa đỏ nấu cua','Bánh đa đỏ gạo mùa','Bánh đa đỏ sợi dẹt']],
  ['46','Huế','HTX Sen Hương Giang','tra-sen',[
    'Trà sen Huế','Trà sen ướp bông','Trà sen sấy chậm','Trà sen hương sớm','Trà sen búp non','Trà sen ướp gạo sen']],
  ['48','Đà Nẵng','HTX Bếp Mè Sông Hàn','me-xung',[
    'Mè xửng đậu phộng','Mè xửng dẻo Đà Nẵng','Mè xửng mè rang','Mè xửng mạch nha','Mè xửng vị gừng','Mè xửng mật mía']],
  ['79','TP Hồ Chí Minh','HTX Cà phê Bến Nghé','coffee',[
    'Cà phê hạt rang vừa','Cà phê hạt rang đậm','Cà phê hạt pha phin','Cà phê rang chậm','Cà phê hạt pha máy','Cà phê phối trộn kiểu Sài Gòn']],
  ['92','Cần Thơ','HTX Lúa Thơm Bến Ninh Kiều','gao',[
    'Gạo thơm Cần Thơ','Gạo trắng hạt dài','Gạo dẻo mùa mới','Gạo tẻ đồng bằng','Gạo thơm dẻo mềm','Gạo trắng vụ đông xuân']],
  ['68','Lâm Đồng','HTX Vườn Dâu Đồi Sương','dau-vuon',[
    'Dâu tây Đà Lạt','Dâu tây chín cây','Dâu tây Đồi Sương','Dâu tây trái lớn','Dâu tây hái sớm','Dâu tây đỏ Lâm Đồng']],
  ['56','Khánh Hòa','HTX Mật Hoa Xứ Trầm','mat-ong',[
    'Mật ong hoa rừng','Mật ong hoa xoài','Mật ong hoa nhãn Khánh Hòa','Mật ong đa hoa','Mật ong hoa điều','Mật ong mùa xuân']],
  ['24','Bắc Ninh','HTX Bánh Quê Kinh Bắc','phu-the',[
    'Bánh phu thê Bắc Ninh','Bánh phu thê nhân đậu xanh','Bánh phu thê dừa sợi','Bánh phu thê hương bưởi','Bánh phu thê vị vani','Bánh phu thê Kinh Bắc']],
  ['91','An Giang','HTX Thốt Nốt Đồng Bảy Núi','thot-not',[
    'Đường thốt nốt An Giang','Đường thốt nốt viên tròn','Đường thốt nốt nấu chè','Đường thốt nốt làm bánh','Đường thốt nốt ép khuôn','Đường thốt nốt Bảy Núi']],
  ['01','Hà Nội','Cơ sở Cốm Hương Thu','com',[
    'Cốm Hà Nội đầu mùa','Cốm nếp cái hoa vàng','Cốm non gói lá sen','Cốm dẻo mùa thu','Cốm mộc Hương Thu','Cốm nếp rang tay']],
  ['31','Hải Phòng','Cơ sở Bánh đa Bếp Cảng','banh-da',[
    'Bánh đa đỏ Bếp Cảng','Bánh đa đỏ nấu cá','Bánh đa đỏ tráng tay','Bánh đa đỏ sợi mềm','Bánh đa đỏ nấu bề bề','Bánh đa đỏ phơi giàn']],
  ['46','Huế','Cơ sở Trà Sen Hiên Nhà','tra-sen',[
    'Trà sen Hiên Nhà','Trà sen ướp thủ công','Trà sen hương dịu','Trà sen mùa hạ','Trà sen lá nhỏ','Trà sen vị đậm']],
  ['48','Đà Nẵng','Cơ sở Mè xửng Hương Phố','me-xung',[
    'Mè xửng Hương Phố','Mè xửng mè trắng','Mè xửng đậu rang','Mè xửng lát mỏng','Mè xửng dẻo mềm','Mè xửng vị quế']],
  ['79','TP Hồ Chí Minh','Cơ sở Rang Xay Góc Phố','coffee',[
    'Cà phê hạt Góc Phố','Cà phê hạt rang sáng','Cà phê hạt rang nâu','Cà phê hạt Robusta','Cà phê hạt Arabica','Cà phê hạt pha sữa đá']],
];

export function demoShop(index: number) {
  const [province, place, name, photos, names] = shops[index];
  return { province, place, name, products: names.map((name, j) => ({
    name, photo: typeof photos === 'string' ? photos : photos[j],
  })) };
}
