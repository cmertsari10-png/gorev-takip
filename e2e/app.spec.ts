import { test, expect } from '@playwright/test';

test.describe('Görev Takip E2E Senaryoları', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/dashboard');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
  });

  test('1. Görev ekleme, 4 sn Geri Al akışı, çöpe taşıma ve geri yükleme', async ({ page }) => {
    await page.goto('/tasks');
    await page.getByPlaceholder('Görev adı *').fill('E2E Test Görevi');
    await page.getByRole('button', { name: /Ekle/ }).click();

    await expect(page.locator('.task-title', { hasText: 'E2E Test Görevi' })).toBeVisible();

    // Tamamlamayı başlat ve Geri Al ile iptal et
    await page.locator('.task-list input[type="checkbox"]').first().click();
    await expect(page.locator('.undo-btn')).toBeVisible();
    await page.locator('.undo-btn').click();
    await expect(page.locator('.task-title', { hasText: 'E2E Test Görevi' })).toBeVisible();

    // Çöpe atma onay modalı
    await page.locator('.task-list .delete-btn').first().click();
    await page.getByRole('button', { name: /Evet, Sil/ }).click();
    await expect(page.locator('.task-title', { hasText: 'E2E Test Görevi' })).toHaveCount(0);

    // Çöp kutusundan geri yükle
    await page.goto('/trash');
    await expect(page.locator('.task-title', { hasText: 'E2E Test Görevi' })).toBeVisible();
    await page.getByRole('button', { name: /Geri Yükle/ }).click();
    await expect(page.locator('.task-title', { hasText: 'E2E Test Görevi' })).toHaveCount(0);

    await page.goto('/tasks');
    await expect(page.locator('.task-title', { hasText: 'E2E Test Görevi' })).toBeVisible();
  });

  test('2. Alışkanlık ekleme ve seri göstergesinin görünmesi', async ({ page }) => {
    await page.goto('/habits');
    await page.getByPlaceholder('Alışkanlık adı *').fill('Sabah Koşusu');
    await page.getByRole('button', { name: /Ekle/ }).click();

    await expect(page.locator('.habit-name', { hasText: 'Sabah Koşusu' })).toBeVisible();
    await expect(page.locator('.habit-meta', { hasText: 'Seri: 0' })).toBeVisible();
  });

  test('3. Ayarlarda koyu tema kalıcılığı ve JSON yedekleme butonları', async ({ page }) => {
    await page.goto('/settings');
    await expect(page.getByRole('button', { name: /JSON Olarak Dışa Aktar/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /JSON Yedekten İçe Aktar/ })).toBeVisible();

    // Navbar veya Ayarlar üzerinden koyu temayı etkinleştir ve yenileme sonrası kontrol et
    await page.locator('.settings-card .theme-switch').click();
    await expect(page.locator('body')).toHaveClass(/dark-theme/);

    await page.reload();
    await expect(page.locator('body')).toHaveClass(/dark-theme/);
  });
});
