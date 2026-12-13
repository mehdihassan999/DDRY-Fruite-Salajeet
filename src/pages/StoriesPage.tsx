import React from 'react';
import { BookOpen, ArrowRight } from 'lucide-react';
import { useApp } from '../context/AppContext';

interface StoriesPageProps {
  navigate: (route: string, param?: string) => void;
}

const ARTICLES = [
  {
    id: 'story_1',
    title: 'Solar Dehydration of Halman Apricots Under High-Altitude Light',
    category: 'Harvest Traditions',
    valley: 'Hunza Valley',
    author: 'Amina Karim, Mountain Agronomist',
    date: 'Autumn Harvest 2026',
    readTime: '6 min read',
    image: '/src/assets/images/product_dried_apricots_1794724686488.jpg',
    summary:
      'For generations, growers across Central Hunza have relied on dry glacial winds and intense alpine UV light at 2,400m to preserve Halman apricots without sulfur dioxide gas.',
    body: [
      'In late summer when glacial streams run full, apricot terraces in Altit and Ganish turn deep gold. Families climb wooden ladders to hand-pick fruit at peak brix sweetness.',
      'Unlike industrial dehydration that uses sulfur dioxide to lock in bright orange hues, traditional stone-rooftop drying creates an unbleached, caramelized amber fruit rich in potassium and natural enzymes.',
      'Every batch exported through SARO undergoes independent moisture and zero-sulfur laboratory verification before sealing.'
    ]
  },
  {
    id: 'story_2',
    title: 'Hand-Carved Walnut Woodcraft & Architectural Joinery of Baltistan',
    category: 'Woodcraft & Design',
    valley: 'Skardu & Shigar',
    author: 'Haji Yusuf, Master Woodcarver',
    date: 'Craft Guild Report',
    readTime: '7 min read',
    image: '/src/assets/images/product_walnut_woodcraft_1794724687367.jpg',
    summary:
      'Seasoned mountain walnut heartwood is hand-turned and chiseled into dry-fruit platters, bowls, and geometric lattice homeware using three-century-old Balti joinery methods.',
    body: [
      'Walnut trees grown along high glacial terraces develop tight, richly grained dark heartwood from slow mountain seasons.',
      'Artisans season naturally fallen timber for up to three years before shaping each bowl by hand and finishing the grain with pure cold-pressed walnut oil—never synthetic varnish.',
      'By listing directly via approved cooperative storefronts on SARO, woodcraft families retain fair-trade pricing for heirloom functional objects.'
    ]
  },
  {
    id: 'story_3',
    title: 'The Women Weavers Preserving Handspun Pattu Mountain Wool',
    category: 'Heritage Textiles',
    valley: 'Karimabad, Hunza',
    author: 'Bibi Zeenat',
    date: 'Winter Loom Journal',
    readTime: '5 min read',
    image: '/src/assets/images/product_handloom_shawl_1794724686984.jpg',
    summary:
      'How a cooperative of 64 master women weavers in Karimabad keeps traditional handspun sheep wool textiles and botanical walnut-husk dyeing alive.',
    body: [
      'Pattu is the indigenous woolen cloth of Gilgit-Baltistan, spun on drop spindles during snowbound winters and woven on wooden foot looms.',
      'Native sheep graze on wild alpine thyme and mountain grasses, producing resilient, naturally breathable fleece dyed with walnut husks and madder root.',
      'Direct-to-buyer storefront orders provide consistent year-round livelihoods directly to village cooperative members.'
    ]
  }
];

export const StoriesPage: React.FC<StoriesPageProps> = ({ navigate }) => {
  const { setPortal } = useApp();

  return (
    <div className="bg-[#FAFAFA] min-h-screen py-8 pb-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-8 space-y-10">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-xs text-[#6B6A65]">
          <button onClick={() => { setPortal('customer'); navigate('home'); }} className="hover:text-[#141413]">
            Home
          </button>
          <span>/</span>
          <span className="text-[#141413] font-medium">The Mountain Journal</span>
        </div>

        {/* Header */}
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded bg-[#F4F4F2] border border-[#E5E5E0] text-[#15332B] text-[11px] font-medium uppercase tracking-wider">
            <BookOpen className="w-3.5 h-3.5" />
            <span>Field Dispatches & Craft Chronicles</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-semibold text-[#141413] tracking-tight">
            The Mountain Journal
          </h1>
          <p className="text-xs sm:text-sm text-[#6B6A65] leading-relaxed">
            Stories from orchardists, women weavers, apiary keepers, and master woodcarvers across Gilgit-Baltistan.
          </p>
        </div>

        {/* Articles List */}
        <div className="space-y-10">
          {ARTICLES.map((article, idx) => (
            <article
              key={article.id}
              className="bg-white rounded-2xl border border-[#E5E5E0] overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-center"
            >
              <div className={`lg:col-span-5 h-72 sm:h-96 relative bg-[#F4F4F2] ${idx % 2 === 1 ? 'lg:order-2' : ''}`}>
                <img
                  src={article.image}
                  alt={article.title}
                  className="w-full h-full object-cover"
                />
                <div className="absolute top-4 left-4">
                  <span className="px-3 py-1 rounded bg-[#15332B] text-white text-[11px] font-medium">
                    {article.category}
                  </span>
                </div>
              </div>

              <div className={`lg:col-span-7 p-6 sm:p-10 space-y-4 ${idx % 2 === 1 ? 'lg:order-1' : ''}`}>
                <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#6B6A65] font-mono">
                  <span>{article.valley}</span>
                  <span>•</span>
                  <span>{article.date}</span>
                  <span>•</span>
                  <span>{article.readTime}</span>
                </div>

                <h2 className="text-2xl font-semibold text-[#141413] leading-snug tracking-tight">
                  {article.title}
                </h2>

                <p className="text-xs sm:text-sm text-[#6B6A65] leading-relaxed">
                  {article.summary}
                </p>

                <div className="space-y-2 pt-1 text-xs text-[#141413]/85 leading-relaxed">
                  {article.body.map((p, i) => (
                    <p key={i}>{p}</p>
                  ))}
                </div>

                <div className="pt-4 border-t border-[#E5E5E0] flex items-center justify-between">
                  <span className="text-xs text-[#6B6A65]">By {article.author}</span>
                  <button
                    onClick={() => {
                      setPortal('customer');
                      navigate('shop');
                    }}
                    className="text-xs font-medium text-[#15332B] hover:underline flex items-center gap-1"
                  >
                    <span>Browse Catalog</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
};
