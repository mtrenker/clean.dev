import { expect, test } from '@playwright/test';
import { projects } from '../src/app/projects';
import { labItems } from '../src/app/lab';
import { buildDouglasWorkCase, isDouglasProject } from '../src/app/work/douglas-case';
import { SUPPORTED_LOCALES, type Locale } from '../src/lib/locale';
import deMessages from '../src/messages/de.json';
import enMessages from '../src/messages/en.json';
import { cvRecommendation } from '../src/app/work/recommendation';
import { formatTechnologies } from '../src/app/work/technology-names';
import { inspectPdf, searchablePdfText } from './helpers/pdf';

const MESSAGES: Record<Locale, Record<string, string>> = { en: enMessages, de: deMessages };

const HISTORY_HEADINGS: Record<Locale, string> = {
  en: 'Project history',
  de: 'Projekthistorie',
};

test.describe('work print CV', () => {
  test.skip(({ isMobile }) => Boolean(isMobile), 'Print uses the desktop document');

  for (const locale of SUPPORTED_LOCALES) {
    test(`prints a dedicated A4 CV document (${locale})`, async ({ page, context, baseURL, browserName }, testInfo) => {
      await context.addCookies([{ name: 'NEXT_LOCALE', value: locale, url: baseURL ?? 'http://127.0.0.1:3000' }]);
      await page.goto('/work');

      // On screen the print document must stay invisible and the normal view intact.
      const printDocument = page.locator('[data-print-document]');
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expect(printDocument).toBeHidden();

      // Under print media the roles flip: CV visible, site chrome and screen view gone.
      await page.emulateMedia({ media: 'print' });
      await expect(printDocument).toBeVisible();
      // Site chrome (nav header, footer, skip link) sits at body level; the print
      // document nests its own header/footer, so scope to direct body children.
      await expect(page.locator('body > header')).toBeHidden();
      await expect(page.locator('body > footer')).toBeHidden();
      await expect(page.locator('#main-content')).toBeHidden();

      const text = await printDocument.innerText();
      expect(text).toContain('Martin Trenker');
      expect(text).toContain('info@clean.dev');
      expect(text).toContain(HISTORY_HEADINGS[locale]);
      const yamiat = labItems.find((item) => item.id === 'yamiat')!;
      const platform = labItems.find((item) => item.id === 'k8s-platform');
      expect(platform, 'k8s-platform lab record').toBeDefined();
      expect(text).toContain(yamiat.ownership[locale]);
      await expect(printDocument.locator('[data-print-certifications]')).toContainText('AWS Certified Developer');
      // The complete chronology remains present, with Douglas represented as
      // one progression-based engagement instead of two repeated entries.
      for (const project of projects.filter((candidate) => !isDouglasProject(candidate))) {
        expect(text).toContain(project.company ?? project.industry?.[locale] ?? project.id);
        expect(text).toContain(project.description[locale]);
      }
      const douglasCase = buildDouglasWorkCase(projects, locale);
      expect(text.toLocaleLowerCase(locale)).toContain(douglasCase.role.toLocaleLowerCase(locale));
      expect(text).toContain(douglasCase.mandate);
      expect(text.match(/Douglas GmbH/g)).toHaveLength(1);
      for (const highlight of douglasCase.highlights) expect(text).toContain(highlight);
      await expect(printDocument.locator('blockquote[cite]')).toHaveCount(1);
      expect(text).toContain('Christoph Meier, Product Owner, Douglas');

      // Firefox/Cairo used to outline the Google Fonts version of Source Sans 3.
      // Check the static print face in both engines, including every used weight.
      await page.evaluate(() => document.fonts.ready);
      await expect(printDocument.locator('h1')).toHaveCSS('font-family', /Source Sans 3 Print/);
      const loaded = await page.evaluate(() => [400, 500, 600].every((weight) => (
        document.fonts.check(`${weight} 12px "Source Sans 3 Print"`, 'Martin München')
      )));
      expect(loaded).toBe(true);

      // Playwright exposes PDF export only for Chromium. Firefox still executes
      // all layout, content, and print-font assertions above.
      if (browserName !== 'chromium') return;

      const pdfPath = testInfo.outputPath(`work-cv-${locale}.pdf`);
      const pdf = await page.pdf({ format: 'A4', printBackground: true, path: pdfPath });
      expect(pdf.byteLength).toBeGreaterThan(20_000);
      await testInfo.attach(`work-cv-${locale}.pdf`, { path: pdfPath, contentType: 'application/pdf' });
      const exported = await inspectPdf(pdfPath);
      expect(exported.fonts).toMatch(/SourceSans3-Regular\s+CID TrueType/);
      expect(exported.fonts).toMatch(/SourceSans3-Semibold\s+CID TrueType/i);
      const searchable = searchablePdfText(exported.text);
      expect(searchable).toContain(searchablePdfText(yamiat.ownership[locale]));
      const labPage = exported.text.split('\f').find((text) => (
        searchablePdfText(text).includes(searchablePdfText(labItems[0].title[locale]))
      ));
      expect(labPage, 'All lab entries should fit on one PDF page').toBeDefined();
      for (const item of labItems) {
        for (const value of [
          item.title[locale], item.description[locale], item.ownership[locale],
          ...item.highlights[locale], item.workflowExample?.[locale] ?? item.operations[locale],
          formatTechnologies(item.technologies),
        ]) {
          expect(searchablePdfText(labPage!)).toContain(searchablePdfText(value));
        }
      }
      const pages = exported.text.split('\f').filter(text => text.trim()).map(searchablePdfText);
      const messages: Record<string, string> = MESSAGES[locale];
      expect(pages).toHaveLength(4);
      const [firstPage, secondPage, earlierPage, systemsPage] = pages;
      expect(earlierPage).toContain(searchablePdfText(messages['work.print.earlier']));
      expect(earlierPage).toContain(searchablePdfText(messages['work.certs.note']));
      expect(systemsPage).toContain(searchablePdfText(messages['work.lab.heading']));
      for (const expected of [
        cvRecommendation.excerpt,
        cvRecommendation.author,
        messages['work.about.p1'],
        messages['work.about.p2'],
        messages['work.case.douglas.team'],
        messages['work.examples.heading'],
        douglasCase.summary,
        douglasCase.inHouseService,
        platform!.ownership[locale],
      ]) {
        expect(firstPage).toContain(searchablePdfText(expected));
      }
      expect(firstPage).not.toContain(searchablePdfText(HISTORY_HEADINGS[locale]));
      // The expired certifications close the history, with their end date.
      expect(firstPage).not.toContain(searchablePdfText(messages['work.certs.note']));
      expect(searchable).toContain(searchablePdfText(messages['work.certs.note']));
      expect(secondPage.startsWith(searchablePdfText(HISTORY_HEADINGS[locale]))).toBe(true);
      for (const expected of ['Martin Trenker', 'info@clean.dev', HISTORY_HEADINGS[locale], douglasCase.company, douglasCase.mandate]) {
        expect(searchable).toContain(searchablePdfText(expected));
      }
      for (const project of projects.filter((candidate) => !isDouglasProject(candidate))) {
        expect(searchable).toContain(searchablePdfText(project.company ?? project.industry?.[locale] ?? project.id));
        expect(searchable).toContain(searchablePdfText(project.description[locale]));
      }
      for (const highlight of douglasCase.highlights) {
        expect(secondPage).toContain(searchablePdfText(highlight));
      }
    });
  }
});
