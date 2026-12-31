-- The sample return terms said 14 days where the approved design says 30.
-- Only the untouched sample text is corrected: terms the owner has edited, in
-- either language, stay as they are. One row, so the lock is brief.
SET LOCAL lock_timeout = '5s';

UPDATE settings
SET return_terms_en = replace(return_terms_en, '14 days', '30 days'),
    return_terms_tr = replace(return_terms_tr, '14 gün', '30 gün'),
    updated_at = now()
WHERE is_demo
  AND return_terms_en = 'Sample terms: unused goods can be returned within 14 days of delivery in their original packaging. Contact us first with your order code.'
  AND return_terms_tr = 'Örnek koşullar: Kullanılmamış ürünler, teslimattan itibaren 14 gün içinde orijinal ambalajıyla iade edilebilir. Önce sipariş kodunuzla bize ulaşın.';
