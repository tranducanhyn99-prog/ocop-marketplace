import {test,expect} from '@playwright/test';

test('T02 and T04 · prototype delivery and cooperative review',async({page},info)=>{
  const mobile=info.project.name==='mobile';
  const button=(name:string)=>page.getByRole('button',{name,exact:true}).first();
  const click=(name:string)=>button(name).click();
  await page.goto('/nguyen-mau');
  await expect(button('Thêm Dâu tây Đà Lạt')).toBeVisible();
  await page.keyboard.press('Tab');
  expect(await page.evaluate(()=>document.activeElement!==document.body)).toBe(true);
  const columns=await page.locator('article').first().evaluate(e=>getComputedStyle(e.parentElement!).gridTemplateColumns.split(' ').length);
  expect(columns).toBe(mobile?2:4);
  if(mobile) await expect(page.locator('nav.bottom button')).toHaveCount(5);
  await page.locator('article').filter({hasText:'Dâu tây Đà Lạt'}).locator('button').first().click();
  await click('Thêm vào giỏ');
  await click('Thêm vào giỏ');
  await click('Xem giỏ (2)');
  await click('Tiếp tục mua');
  await click('Thêm Cà phê Arabica Cầu Đất');
  await click('Thêm Mật ong hoa cà phê');
  await click('Giỏ hàng, 4 sản phẩm');
  const address=page.locator('select[aria-label="Địa chỉ giao hàng"]:visible').first();
  await address.selectOption('far');
  await expect(button('Xem tóm tắt')).toBeDisabled();
  await expect(page.getByText(/Hàng tươi ngoài vùng giao/)).toBeVisible();
  await address.selectOption('local');
  await click('Xem tóm tắt');
  await expect(page.locator('.order')).toHaveCount(2);
  for(const amount of ['230.000','320.000','550.000']) await expect(page.locator('body')).toContainText(amount);
  await page.screenshot({path:info.outputPath('summary.png'),fullPage:true});
  if(mobile){await click('Tài khoản');await click('HTX');}
  else {
    await click('Kênh HTX');
    await click('Thanh bên');
    await expect(button('Thanh bên')).toHaveAttribute('aria-expanded','false');
    await click('Thanh bên');
  }
  const field=page.getByLabel('Tên sản phẩm').first();
  await field.fill('   ');
  await click('Gửi thành viên xác nhận');
  await expect(page.getByRole('alert').first()).toBeVisible();
  await field.fill('Dâu mẫu');
  await click('Gửi thành viên xác nhận');
  await click('Chuyển sang Thành viên');
  await click('Xác nhận và gửi duyệt');
  await click('Chuyển sang Kiểm duyệt');
  await page.getByLabel('Lý do yêu cầu bổ sung').fill('Ghi rõ vùng trồng');
  await click('Yêu cầu bổ sung');
  await click('Chuyển sang HTX');
  await expect(page.getByText(/Ghi rõ vùng trồng/)).toBeVisible();
  await page.screenshot({path:info.outputPath('review.png'),fullPage:true});
});
