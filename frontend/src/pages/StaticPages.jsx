import { Link } from 'react-router'
import { useI18n } from '../lib/i18n'

export function PrivacyPage() {
  const { t } = useI18n()
  return (
    <article className="narrow-wide prose">
      <h1>{t('priv.title')}</h1>
      <p className="alert alert-info">{t('priv.draft')}</p>
      <h2 className="h3">{t('priv.q1')}</h2>
      <p>{t('priv.a1')}</p>
      <h2 className="h3">{t('priv.q2')}</h2>
      <p>{t('priv.a2')}</p>
      <h2 className="h3">{t('priv.q3')}</h2>
      <ul>
        <li>{t('priv.l1')}</li>
        <li>{t('priv.l2')}</li>
        <li>{t('priv.l3')}</li>
        <li>{t('priv.l4')}</li>
      </ul>
      <h2 className="h3">{t('priv.q4')}</h2>
      <p>{t('priv.a4')}</p>
      <p>
        <Link to="/">{t('common.backToMap')}</Link>
      </p>
    </article>
  )
}

export function NotFoundPage() {
  const { t } = useI18n()
  return (
    <section>
      <h1>{t('notfound.title')}</h1>
      <p>
        <Link to="/">{t('common.backToMap')}</Link>
      </p>
    </section>
  )
}
