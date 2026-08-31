import { useApp, WikiPage } from '@/stores/appStore';
import { useState } from 'react';

const categories = [
  { key: 'all', label: 'All' },
  { key: 'sop', label: 'SOPs' },
  { key: 'faq', label: 'FAQs' },
  { key: 'guide', label: 'Guides' },
  { key: 'best-practice', label: 'Best Practices' },
] as const;

export default function Wiki() {
  const { wikiPages, addWikiPage, updateWikiPage, search } = useApp();
  const [filter, setFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [editing, setEditing] = useState<WikiPage | null>(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ title: '', content: '', category: 'guide' as WikiPage['category'], author: 'You' });

  const filtered = wikiPages.filter(p => {
    const matchCat = filter === 'all' || p.category === filter;
    const matchSearch = !searchQuery || p.title.toLowerCase().includes(searchQuery.toLowerCase()) || p.content.toLowerCase().includes(searchQuery.toLowerCase());
    return matchCat && matchSearch;
  });

  const handleSave = () => {
    if (editing) {
      updateWikiPage(editing.id, { title: form.title, content: form.content, category: form.category });
    } else {
      addWikiPage(form);
    }
    setEditing(null);
    setCreating(false);
    setForm({ title: '', content: '', category: 'guide', author: 'You' });
  };

  const openEdit = (page: WikiPage) => {
    setForm({ title: page.title, content: page.content, category: page.category, author: page.author });
    setEditing(page);
    setCreating(true);
  };

  return (
    <div className="max-w-4xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Wiki</h1>
          <p className="text-muted-foreground mt-1">Knowledge base for your team</p>
        </div>
        <button onClick={() => { setCreating(true); setEditing(null); setForm({ title: '', content: '', category: 'guide', author: 'You' }); }} className="btn-emerald rounded-md">
          New Page
        </button>
      </div>

      {/* Search + Filter */}
      <div className="flex gap-3 mb-6">
        <input
          type="text"
          placeholder="Search wiki..."
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          className="input-field flex-1"
        />
        <div className="flex gap-1">
          {categories.map(cat => (
            <button
              key={cat.key}
              onClick={() => setFilter(cat.key)}
              className={`px-3 py-2 text-xs font-semibold rounded-md transition-colors ${
                filter === cat.key ? 'bg-emerald text-beige' : 'bg-secondary text-muted-foreground hover:text-foreground'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {creating ? (
        <div className="content-card rounded-md p-6">
          <h2 className="text-lg font-bold mb-4">{editing ? 'Edit Page' : 'New Wiki Page'}</h2>
          <div className="space-y-4">
            <input
              type="text"
              placeholder="Page title"
              value={form.title}
              onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
              className="input-field"
            />
            <select
              value={form.category}
              onChange={e => setForm(f => ({ ...f, category: e.target.value as WikiPage['category'] }))}
              className="input-field"
            >
              <option value="guide">Guide</option>
              <option value="sop">SOP</option>
              <option value="faq">FAQ</option>
              <option value="best-practice">Best Practice</option>
            </select>
            <textarea
              placeholder="Write your content here (supports markdown)..."
              value={form.content}
              onChange={e => setForm(f => ({ ...f, content: e.target.value }))}
              className="input-field min-h-[200px] font-serif-content"
              rows={10}
            />
            <div className="flex gap-2">
              <button onClick={handleSave} className="btn-emerald rounded-md" disabled={!form.title.trim()}>
                {editing ? 'Update' : 'Create'} Page
              </button>
              <button onClick={() => { setCreating(false); setEditing(null); }} className="px-4 py-2.5 text-sm border border-border rounded-md hover:bg-secondary transition-colors">
                Cancel
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.length === 0 ? (
            <p className="text-muted-foreground text-sm py-8 text-center">No wiki pages found.</p>
          ) : (
            filtered.map(page => (
              <div key={page.id} className="content-card rounded-md p-5 cursor-pointer hover:bg-secondary transition-colors" onClick={() => openEdit(page)}>
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="text-sm font-semibold">{page.title}</h3>
                      <span className="badge-copper">{page.category}</span>
                    </div>
                    <p className="text-xs text-muted-foreground font-serif-content line-clamp-2">{page.content}</p>
                  </div>
                  <div className="text-right flex-shrink-0 ml-4">
                    <p className="text-xs text-muted-foreground">{page.author}</p>
                    <p className="text-xs text-muted-foreground">{page.updatedAt}</p>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
