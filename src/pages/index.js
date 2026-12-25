import React from 'react';
import Layout from '@theme/Layout';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';

import Search from '@site/src/components/Search'

function Home() {
  const {siteConfig = {}} = useDocusaurusContext();
  return (
    <Layout
      title={`${siteConfig.title}`}
      description="Joern Query Database">
      <main>
        <Search />
      </main>
    </Layout>
  );
}

export default Home;
