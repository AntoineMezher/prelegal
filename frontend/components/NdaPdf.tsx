import { Document, Font, Link, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { SIGNATURE_ROWS, type Block, type Inline, type NdaDocument } from "@/lib/nda/document";
import type { Party } from "@/lib/nda/form";

const BORDER = "1pt solid #a1a1aa";

const styles = StyleSheet.create({
  page: { padding: 56, fontFamily: "Times-Roman", fontSize: 10.5, lineHeight: 1.45, color: "#18181b" },
  title: { fontFamily: "Times-Bold", fontSize: 18, textAlign: "center", marginBottom: 14 },
  heading: {
    fontFamily: "Times-Bold",
    fontSize: 13,
    marginTop: 18,
    marginBottom: 8,
    paddingBottom: 3,
    borderBottom: BORDER,
  },
  paragraph: { marginBottom: 8 },
  small: { fontSize: 8, color: "#71717a", marginBottom: 8 },
  fieldLabel: { fontFamily: "Times-Bold", marginBottom: 1 },
  field: { marginBottom: 8 },
  bold: { fontFamily: "Times-Bold" },
  link: { color: "#18181b" },
  table: { marginVertical: 10, borderTop: BORDER, borderLeft: BORDER },
  row: { flexDirection: "row" },
  cell: { flex: 1, minHeight: 26, padding: 5, borderRight: BORDER, borderBottom: BORDER },
  labelCell: {
    width: 110,
    minHeight: 26,
    padding: 5,
    borderRight: BORDER,
    borderBottom: BORDER,
    fontFamily: "Times-Bold",
  },
});

// react-pdf hyphenates long words by default ("commonpa-per.com"); legal text should never be split.
Font.registerHyphenationCallback((word) => [word]);

function Runs({ runs }: { runs: Inline[] }) {
  return runs.map((run, i) => {
    if (run.href) {
      return (
        <Link key={i} src={run.href} style={styles.link}>
          {run.text}
        </Link>
      );
    }
    return (
      <Text key={i} style={run.bold || run.ref ? styles.bold : undefined}>
        {run.text}
      </Text>
    );
  });
}

function SignatureTable({ intro, parties }: { intro: string; parties: [Party, Party] }) {
  const rows = [{ label: "", values: ["PARTY 1", "PARTY 2"] }].concat(
    SIGNATURE_ROWS.map((row) => ({ label: row.label, values: parties.map(row.value) })),
  );
  return (
    <View wrap={false}>
      <Text style={styles.paragraph}>{intro}</Text>
      <View style={styles.table}>
        {rows.map((row, r) => (
          <View key={r} style={styles.row}>
            <Text style={styles.labelCell}>{row.label}</Text>
            {row.values.map((value, c) => (
              <Text key={c} style={r === 0 ? [styles.cell, styles.bold] : styles.cell}>
                {value}
              </Text>
            ))}
          </View>
        ))}
      </View>
    </View>
  );
}

function BlockView({ block }: { block: Block }) {
  switch (block.type) {
    case "title":
      return <Text style={styles.title}>{block.text}</Text>;
    case "heading":
      return <Text style={styles.heading}>{block.text}</Text>;
    case "paragraph":
      return (
        <Text style={block.small ? styles.small : styles.paragraph}>
          <Runs runs={block.runs} />
        </Text>
      );
    case "field":
      return (
        <View style={styles.field} wrap={false}>
          <Text style={styles.fieldLabel}>{block.label}</Text>
          <Text>
            <Runs runs={block.runs} />
          </Text>
        </View>
      );
    case "clause":
      return (
        <Text style={styles.paragraph}>
          {block.number}. <Runs runs={block.runs} />
        </Text>
      );
    case "signatures":
      return <SignatureTable intro={block.intro} parties={block.parties} />;
  }
}

/** The filled-in NDA as a react-pdf document. Mirrors NdaPreview block for block. */
export default function NdaPdf({ document }: { document: NdaDocument }) {
  return (
    <Document title="Mutual Non-Disclosure Agreement" creator="Prelegal">
      <Page size="LETTER" style={styles.page}>
        {document.map((block, i) => (
          <BlockView key={i} block={block} />
        ))}
      </Page>
    </Document>
  );
}
