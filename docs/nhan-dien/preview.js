const form = document.querySelector('form')
const quantity = document.querySelector('#quantity')
const stock = document.querySelector('#stock')
const error = document.querySelector('#error')
const message = document.querySelector('#message')
const dialog = document.querySelector('dialog')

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

  document.querySelector('#summary').textContent =
    `Dâu tây Đà Lạt · Từ ${stock.textContent} hộp thành ${quantity.valueAsNumber} hộp.`
  dialog.showModal()
})

document.querySelector('#cancel').addEventListener('click', () => dialog.close())
document.querySelector('#confirm').addEventListener('click', () => {
  stock.textContent = quantity.valueAsNumber
  dialog.close()
  message.textContent = `Đã cập nhật tồn kho mẫu thành ${stock.textContent} hộp.`
})
