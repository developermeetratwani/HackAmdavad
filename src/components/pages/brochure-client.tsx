import Typography from '@/components/Typography';
import { HighlightPrizeText } from '@/components/ui/highlight-prize';
import { brochures } from '@/config/brochure';

export function BrochureClient() {
  const getViewUrl = (url: string | null) => {
    if (!url) return null;
    return url.includes('drive.google.com')
      ? url.replace('/view', '/preview')
      : url;
  };

  const getDownloadUrl = (url: string | null) => {
    if (!url) return null;
    if (url.includes('drive.google.com')) {
      const fileIdMatch = url.match(/\/d\/([a-zA-Z0-9-_]+)/);
      if (fileIdMatch) {
        return `https://drive.google.com/uc?export=download&id=${fileIdMatch[1]}`;
      }
    }
    return url;
  };

  return (
    <main className="min-h-screen w-full flex flex-col bg-surface-page pt-20">
      <div className="container mx-auto px-4 py-16 max-w-6xl">
        <div className="text-center mb-12">
          <Typography.H1 className="font-sketch-block font-normal text-[#F97316] mb-4">
            Brochures
          </Typography.H1>
          <Typography.P className="text-ink-secondary max-w-2xl mx-auto">
            Download our brochures to learn more about Amdavad Hacks 2027 and
            partnership opportunities.
          </Typography.P>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {brochures.map((brochure) => (
            <div
              key={brochure.id}
              className="bg-surface-card rounded-2xl border border-border-gold shadow-lg overflow-hidden hover:shadow-xl transition-shadow duration-300"
            >
              <div className="p-6">
                <Typography.H2 className="font-semibold text-xl md:text-2xl mb-2 text-ink-primary">
                  {brochure.title}
                </Typography.H2>
                <Typography.P className="text-ink-secondary mb-6">
                  <HighlightPrizeText text={brochure.description} />
                </Typography.P>

                <div className="flex gap-4">
                  {brochure.comingSoon ? (
                    <div className="flex-1 flex items-center justify-center bg-surface-tint text-ink-accent border border-[#F97316]/30 px-4 py-3 rounded-lg">
                      <span className="font-semibold">Coming Soon</span>
                    </div>
                  ) : (
                    <>
                      <a
                        href={getViewUrl(brochure.pdfUrl) ?? '#'}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 flex items-center justify-center bg-[#F97316] text-white px-4 py-3 rounded-lg hover:brightness-105 transition-all duration-200 cursor-pointer"
                      >
                        <span className="font-medium">View PDF</span>
                      </a>

                      <a
                        href={getDownloadUrl(brochure.pdfUrl) ?? '#'}
                        download={`${brochure.title.replace(/\s+/g, '_')}.pdf`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 flex items-center justify-center bg-[#171717] text-white px-4 py-3 rounded-lg hover:bg-[#38332d] transition-colors duration-200 cursor-pointer"
                      >
                        <span className="font-medium">Download</span>
                      </a>
                    </>
                  )}
                </div>
              </div>

              <div className="bg-surface-page p-6 border-t border-border-subtle">
                <div className="md:hidden rounded-lg border border-border-subtle bg-surface-card p-6 text-center space-y-2">
                  <p className="font-averta-std font-bold text-sm text-ink-primary">
                    {brochure.comingSoon ? 'Coming Soon' : 'Official PDF Deck'}
                  </p>
                  <p className="font-averta-std text-xs text-ink-secondary">
                    {brochure.comingSoon
                      ? 'This brochure will be published soon.'
                      : 'Tap View PDF or Download above to open cleanly on mobile.'}
                  </p>
                </div>
                <div className="hidden md:flex aspect-[8.5/11] bg-surface-card rounded-lg border border-border-subtle items-center justify-center">
                  {brochure.comingSoon ? (
                    <div className="text-center p-8">
                      <Typography.H3 className="text-[#D4A853] font-sketch-block font-normal">
                        Coming Soon
                      </Typography.H3>
                    </div>
                  ) : (
                    <iframe
                      src={
                        brochure.pdfUrl &&
                        brochure.pdfUrl.includes('drive.google.com')
                          ? brochure.pdfUrl.replace('/view', '/preview')
                          : `${brochure.pdfUrl}#view=FitH&toolbar=0`
                      }
                      className="w-full h-full rounded-lg"
                      title={brochure.title}
                      loading="lazy"
                      allow="autoplay"
                    />
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
