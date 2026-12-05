import { expect, test } from '@playwright/test'

test.describe('SENAI HUB smoke', () => {
  test('landing page loads', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('link', { name: /entrar|sign in|login/i }).first()).toBeVisible()
  })

  test('login page shows access request link', async ({ page }) => {
    await page.goto('/login')
    await expect(page.getByRole('heading', { name: /acesse|sign in|acceda/i })).toBeVisible()
    await expect(page.getByRole('link', { name: /solicitar|request access/i })).toBeVisible()
  })

  test('login failure is announced and linked to the fields', async ({ page }) => {
    await page.route('**/api/auth/login', async (route) => {
      await route.fulfill({ status: 401, contentType: 'application/json', body: JSON.stringify({ message: 'Credenciais inválidas.' }) })
    })

    await page.goto('/login')
    await page.getByLabel(/e-mail|email|correo/i).fill('teste@example.com')
    await page.getByLabel(/^senha$|password|contraseña/i).fill('senha-invalida')
    await page.getByRole('button', { name: /entrar|sign in|iniciar/i }).click()

    await expect(page.getByRole('alert')).toBeVisible()
    await expect(page.locator('#login-email')).toHaveAttribute('aria-describedby', 'login-error')
    await expect(page.locator('#login-password')).toHaveAttribute('aria-describedby', 'login-error')
  })

  test('login remains reachable with enlarged content', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 })
    await page.goto('/login')
    await page.evaluate(() => { document.documentElement.style.fontSize = '200%' })

    await expect(page.getByLabel(/e-mail|email|correo/i)).toBeVisible()
    await expect(page.getByRole('button', { name: /entrar|sign in|iniciar/i })).toBeVisible()
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1)
    expect(overflow).toBe(false)
  })

  test('login fields and password control work by keyboard', async ({ page }) => {
    await page.goto('/login')
    const email = page.getByLabel(/e-mail|email|correo/i)
    const password = page.getByLabel(/^senha$|password|contraseña/i)
    await email.focus()
    await page.keyboard.press('Tab')
    await expect(password).toBeFocused()
    await page.keyboard.press('Tab')
    const showPassword = page.getByRole('button', { name: /mostrar senha|show password|mostrar contraseña/i })
    await expect(showPassword).toBeFocused()
    await page.keyboard.press('Space')
    await expect(password).toHaveAttribute('type', 'text')
  })

  test('request access form submits', async ({ page }) => {
    await page.route('**/api/access-requests', async (route) => {
      await route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify({ message: 'Solicitacao recebida.', data: { id: 1 } }),
      })
    })

    await page.goto('/solicitar-acesso')
    await page.getByLabel(/nome|name/i).fill('Usuario Teste')
    await page.getByLabel(/e-mail|email|correo/i).fill('teste@example.com')
    await page.getByRole('button', { name: /enviar|submit/i }).click()
    await expect(page.getByText(/recebida|received/i)).toBeVisible()
  })
})
