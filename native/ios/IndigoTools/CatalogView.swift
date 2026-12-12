import SwiftUI

// Přehled všech nástrojů po skupinách (pořadí a názvy z registry.json), s hledáním.
struct CatalogView: View {
    @State private var query = ""
    @SceneStorage("nastroj") private var openSlug = ""
    @State private var path: [Tool] = []

    private var groups: [(name: String, tools: [Tool])] {
        let needle = query.trimmingCharacters(in: .whitespaces)
        guard !needle.isEmpty else { return Registry.groups }
        return Registry.groups.compactMap { group in
            let tools = group.tools.filter {
                $0.name.localizedStandardContains(needle) || $0.summary.localizedStandardContains(needle)
            }
            return tools.isEmpty ? nil : (group.name, tools)
        }
    }

    var body: some View {
        NavigationStack(path: $path) {
            List {
                ForEach(groups, id: \.name) { group in
                    Section(group.name) {
                        ForEach(group.tools) { tool in
                            NavigationLink(value: tool) { ToolRow(tool: tool) }
                        }
                    }
                }
                Section {
                } footer: {
                    VStack(alignment: .leading, spacing: 6) {
                        Text(L.t("footer"))
                        Link("nastroje.indigostudio.cz", destination: URL(string: "https://nastroje.indigostudio.cz\(Lang.current.webPrefix)/")!)
                    }
                    .font(.footnote)
                }
            }
            .navigationTitle(L.t("title"))
            .searchable(text: $query, prompt: L.t("search"))
            .navigationDestination(for: Tool.self) { ToolScreen(tool: $0) }
        }
        .tint(Color("AccentColor"))
        // naposledy otevřený nástroj zůstane otevřený i po návratu do aplikace
        .onAppear {
            if path.isEmpty, let tool = Registry.tools.first(where: { $0.slug == openSlug }) { path = [tool] }
        }
        .onChange(of: path) { _, newValue in openSlug = newValue.last?.slug ?? "" }
    }
}

private struct ToolRow: View {
    let tool: Tool

    var body: some View {
        let palette = Palette(tool.slug)
        HStack(spacing: 14) {
            Image(systemName: tool.symbol)
                .font(.system(size: 17, weight: .semibold))
                .foregroundStyle(palette.accent)
                .frame(width: 38, height: 38)
                .background(palette.dark ? palette.paper : palette.wash, in: RoundedRectangle(cornerRadius: 10, style: .continuous))
                .accessibilityHidden(true)
            VStack(alignment: .leading, spacing: 2) {
                Text(tool.name).font(.body.weight(.medium))
                Text(tool.summary).font(.footnote).foregroundStyle(.secondary).lineLimit(2)
            }
        }
        .padding(.vertical, 2)
    }
}

// Nástroj: nativní obrazovka, kde je, jinak webová verze z nastroje.indigostudio.cz.
struct ToolScreen: View {
    let tool: Tool

    var body: some View {
        Group {
            switch tool.slug {
            case "dph": VATView(tool: tool)
            case "casovac": TimerView(tool: tool)
            case "prevody-men": CurrencyView(tool: tool)
            default: WebToolView(tool: tool)
            }
        }
        .navigationTitle(tool.name)
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            ToolbarItem(placement: .primaryAction) {
                Menu {
                    ShareLink(item: tool.publicURL) { Label(L.t("share"), systemImage: "square.and.arrow.up") }
                    Link(destination: tool.publicURL) { Label(L.t("web"), systemImage: "safari") }
                } label: {
                    Image(systemName: "ellipsis.circle").accessibilityLabel(tool.name)
                }
            }
        }
    }
}

// Společné prvky nativních nástrojů v barvách nástroje (jako panel na webu).
struct ToolPage<Content: View>: View {
    let palette: Palette
    @ViewBuilder let content: Content

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 16) { content }
                .padding(16)
                .frame(maxWidth: 640)
                .frame(maxWidth: .infinity)
        }
        .scrollDismissesKeyboard(.interactively)
        .background(palette.paper.ignoresSafeArea())
        .foregroundStyle(palette.ink)
        .tint(palette.accent)
        .environment(\.colorScheme, palette.dark ? .dark : .light)
        .toolbarBackground(palette.paper, for: .navigationBar)
        .toolbarColorScheme(palette.dark ? .dark : .light, for: .navigationBar)
        .toolbar {
            ToolbarItemGroup(placement: .keyboard) {
                Spacer()
                Button(L.t("done")) {
                    UIApplication.shared.sendAction(#selector(UIResponder.resignFirstResponder), to: nil, from: nil, for: nil)
                }
            }
        }
    }
}

struct Panel<Content: View>: View {
    let palette: Palette
    @ViewBuilder let content: Content

    var body: some View {
        VStack(alignment: .leading, spacing: 16) { content }
            .padding(16)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(palette.surface, in: RoundedRectangle(cornerRadius: 16, style: .continuous))
            .overlay(RoundedRectangle(cornerRadius: 16, style: .continuous).stroke(palette.line))
    }
}

struct FieldLabel<Content: View>: View {
    let title: String
    let palette: Palette
    @ViewBuilder let content: Content

    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            Text(title).font(.subheadline.weight(.medium)).foregroundStyle(palette.muted)
            content
                .padding(.horizontal, 12)
                .frame(minHeight: 48)
                .frame(maxWidth: .infinity, alignment: .leading)
                .background(palette.paper, in: RoundedRectangle(cornerRadius: 12, style: .continuous))
                .overlay(RoundedRectangle(cornerRadius: 12, style: .continuous).stroke(palette.line))
        }
    }
}

struct ResultRows: View {
    let rows: [(String, String)]
    let palette: Palette

    var body: some View {
        VStack(spacing: 8) {
            ForEach(rows, id: \.0) { row in
                HStack {
                    Text(row.0).foregroundStyle(palette.muted)
                    Spacer()
                    Text(row.1).fontWeight(.semibold).monospacedDigit()
                }
                .accessibilityElement(children: .combine)
            }
        }
    }
}

struct BigResult: View {
    let value: String

    var body: some View {
        Text(value)
            .font(.system(size: 40, weight: .semibold, design: .serif))
            .monospacedDigit()
            .minimumScaleFactor(0.5)
            .lineLimit(1)
            .textSelection(.enabled)
            .accessibilityAddTraits(.updatesFrequently)
    }
}
