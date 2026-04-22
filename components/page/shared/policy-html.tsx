type PolicyHtmlProps = {
  html: string;
};

export function PolicyHtml({ html }: PolicyHtmlProps) {
  return <div data-component="PolicyHtml" dangerouslySetInnerHTML={{ __html: html }} />;
}
