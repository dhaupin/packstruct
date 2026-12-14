/**
 * routes.jsx - the site's client routes, one { path, element } per page.
 *
 * The shell AppLayout renders exactly this list (plus the not-found catch-all),
 * so it is the site's route table. Keep the paths in sync with site.config.js
 * (the sitemap/SSR list) and pages/seo.js (the extra prerender routes).
 *
 * Site-owned: `update` never overwrites this file.
 */
import Home from './Home.jsx'
import Why from './Why.jsx'
import What from './What.jsx'
import About from './About.jsx'
import Packs from './Packs.jsx'
import Spec from './Spec.jsx'
import Lint from './Lint.jsx'
import Showcase from './Showcase.jsx'
import Start from './Start.jsx'
import Extend from './Extend.jsx'
import Enterprise from './Enterprise.jsx'
import Terms from './Terms.jsx'
import Privacy from './Privacy.jsx'
import Status from './Status.jsx'

export const routes = [
  { path: '/', element: <Home /> },
  { path: '/why', element: <Why /> },
  { path: '/what', element: <What /> },
  { path: '/about', element: <About /> },
  { path: '/packs', element: <Packs /> },
  { path: '/spec', element: <Spec /> },
  { path: '/lint', element: <Lint /> },
  { path: '/showcase', element: <Showcase /> },
  { path: '/start', element: <Start /> },
  { path: '/extend', element: <Extend /> },
  { path: '/enterprise', element: <Enterprise /> },
  { path: '/terms', element: <Terms /> },
  { path: '/privacy', element: <Privacy /> },
  { path: '/status', element: <Status /> },
]
