const form = document.querySelector('form')
const quantity = document.querySelector('#quantity')
const stock = document.querySelector('#stock')
const error = document.querySelector('#error')
const message = document.querySelector('#message')
const dialog = document.querySelector('dialog')
const copyStatus = document.querySelector('#copy-status')

for (const button of document.querySelectorAll('.palette button')) {
  const swatch = button.querySelector('small')
  const code = swatch.textContent
  button.setAttribute('aria-label', `Sao chép màu ${button.firstChild.textContent} ${code}`)
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(code)
      copyStatus.textContent = `Đã sao chép mã màu ${code}.`
    } catch {
      const range = document.createRange()
      range.selectNodeContents(swatch)
      const selection = window.getSelection()
      selection.removeAllRanges()
      selection.addRange(range)
      copyStatus.textContent = `Trình duyệt chặn sao chép. Hãy sao chép mã ${code} đã chọn.`
    }
  })
}

function clearFeedback() {
  message.textContent = ''
  error.hidden = true
  quantity.removeAttribute('aria-invalid')
}

quantity.addEventListener('input', clearFeedback)
form.addEventListener('reset', () => {
  clearFeedback()
  stock.textContent = quantity.defaultValue
  message.textContent = 'Đã khôi phục dữ liệu mẫu.'
})

form.addEventListener('submit', event => {
  event.preventDefault()
  clearFeedback()
  if (!quantity.validity.valid) {
    error.hidden = false
    quantity.setAttribute('aria-invalid', 'true')
    quantity.focus()
    return
  }

  const next = quantity.valueAsNumber
  const change = next - Number(stock.textContent)
  const direction = change > 0 ? 'tăng' : 'giảm'
  const difference = change === 0 ? 'giữ nguyên' : `${direction} ${Math.abs(change)} hộp`
  document.querySelector('#summary').textContent =
    `Dâu tây Đà Lạt · Từ ${stock.textContent} hộp thành ${next} hộp (${difference}).`
  dialog.showModal()
})

document.querySelector('#cancel').addEventListener('click', () => dialog.close())
document.querySelector('#confirm').addEventListener('click', () => {
  stock.textContent = quantity.valueAsNumber
  dialog.close()
  message.textContent = `Đã cập nhật tồn kho mẫu thành ${stock.textContent} hộp.`
})
