import { Document, Font, Link, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { SIGNATURE_ROWS, type Block, type Party, type Run } from "@/lib/document";

const BORDER = "1pt solid #a1a1aa";

const styles = StyleSheet.create({
  page: { padding: 56, fontFamily: "Times-Roman", fontSize: 10.5, lineHeight: 1.45, color: "#18181b" },
  disclaimer: { fontSize: 9, padding: 8, marginBottom: 16, border: "1pt solid #ecad0a", color: "#032147" },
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
  clause: { marginBottom: 6 },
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

function Runs({ runs }: { runs: Run[] }) {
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

function SignatureTable({ intro, roles, parties }: { intro: string; roles: [string, string]; parties: [Party, Party] }) {
  const rows = [{ label: "", values: roles.map((role) => role.toUpperCase()) }].concat(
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
    case "disclaimer":
      return <Text style={styles.disclaimer}>{block.text}</Text>;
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
        <Text style={[styles.clause, { marginLeft: block.level * 18 }]}>
          {block.label} <Runs runs={block.runs} />
        </Text>
      );
    case "signatures":
      return <SignatureTable intro={block.intro} roles={block.roles} parties={block.parties} />;
  }
}

/** The filled-in document as a react-pdf document. Mirrors DocumentPreview block for block. */
export default function DocumentPdf({ title, blocks }: { title: string; blocks: Block[] }) {
  return (
    <Document title={title} creator="Prelegal">
      <Page size="LETTER" style={styles.page}>
        {blocks.map((block, i) => (
          <BlockView key={i} block={block} />
        ))}
      </Page>
    </Document>
  );
}
