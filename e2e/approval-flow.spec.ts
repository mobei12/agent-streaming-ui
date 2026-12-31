import { expect, test } from '@playwright/test'

test('approval scenario pauses, then resumes after the user approves', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Cardstream' })).toBeVisible()

  await page.getByTestId('scenario-approval').click()
  await expect(page.getByTestId('session-status')).toHaveText('等待审批', { timeout: 20_000 })

  const approval = page.locator('[data-card-id="ship-approval"]')
  await expect(approval).toHaveAttribute('data-status', 'complete')
  await expect(page.getByRole('button', { name: '批准并继续' })).toBeEnabled()

  await page.getByRole('button', { name: '批准并继续' }).click()
  await expect(page.getByTestId('session-status')).toHaveText('已结束', { timeout: 20_000 })
  await expect(page.locator('[data-card-id="ship-form"]')).toHaveAttribute('data-status', 'complete')
  await expect(page.getByText('已批准，会话继续。')).toBeVisible()
})
