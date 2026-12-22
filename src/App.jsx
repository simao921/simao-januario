import { useRef } from 'react'
import { LAST, SCENES, SCENE_SCREENS } from './motion.js'
import { useTimeline } from './useTimeline.js'
import source from './wall/virar.js?raw'
import marta from './img/marta.jpg'
import homely from './img/homely.jpg'
import obragoito from './img/obragoito.jpg'
import rodinhas from './img/rodinhas.jpg'
import vectra from './img/vectra.jpg'
import imprime from './img/imprime.jpg'

const CHAPTERS = [
  ['inicio', 'Início'], ['idade', 'Idade'], ['portugal', 'Portugal'], ['codigo', 'Código'], ['web', 'Web'], ['cubo', '3D'],
  ['ferramentas', 'Fora do browser'], ['ciclo', 'O ciclo'], ['casa', 'Marta’s Home'], ['projetos', 'Projetos'],
  ['numeros', 'Números'], ['teclado', 'Jogo'], ['fim', 'A seguir'],
]
const PROJECTS = [
  { image: marta, name: 'Marta’s Home', text: 'Decorar a casa em 3D. React e Three.js.', link: 'https://martinha-omega.vercel.app' },
  { image: homely, name: 'Homely Tidy', text: 'Anúncio vertical de 18 segundos, montado em código com Remotion.' },
  { image: imprime, name: 'Pede Imprime 3D', text: 'Loja de impressão 3D. Next.js e TypeScript.', link: 'https://pede-imprime-3d.vercel.app' },
  { image: obragoito, name: 'Obragoito', text: 'Construção civil e obras públicas. React e TypeScript.', link: 'https://obragoito.vercel.app' },
  { image: rodinhas, name: 'O Rodinhas', text: 'Marisqueira em Sesimbra, com ementa e pedidos. React e Express.', link: 'https://marisqueira-rodinhas.vercel.app' },
  { image: vectra, name: 'Vectra Digital', text: 'Serviços digitais com orçamento na hora. HTML, CSS e JavaScript.', link: 'https://vectra-digital-theta.vercel.app' },
]

const Scene = ({ name, children }) => (
  <section className={`scene ${name}`} aria-label={CHAPTERS.find(([id]) => id === name)[1]}>
    {children}
  </section>
)

// Cada linha sobe de dentro da sua máscara e a letra alarga com o scroll.
const Lines = ({ lines }) => (
  <h2 className="lines">
    {lines.map((line, i) => (
      <span className="line" key={line} style={{ '--i': i }}>
        <span>{line} </span>
      </span>
    ))}
  </h2>
)

const Facts = ({ items }) => (
  <dl className="facts">
    {items.map(([term, value]) => (
      <div key={term}>
        <dt>{term}</dt>
        <dd>{value}</dd>
      </div>
    ))}
  </dl>
)

export default function App() {
  const root = useRef(null)
  const canvas = useRef(null)
  useTimeline(root, canvas)

  return (
    <main ref={root} style={{ '--scenes': SCENES, '--screens': SCENE_SCREENS }}>
      {CHAPTERS.map(([id], i) => (
        <i className="anchor" id={id} key={id} style={{ '--i': i }} />
      ))}
      <div className="stage">
        <canvas ref={canvas} aria-hidden="true" />

        <Scene name="inicio">
          <h1>Simão Januário</h1>
          <div className="space">
            <p className="role">Programador</p>
            <p className="cue">Desce. Ou carrega e não largues.</p>
          </div>
        </Scene>

        <Scene name="idade">
          <p className="sr">14</p>
          <Lines lines={['anos.']} />
          <p className="body">Quase todo o código da minha vida ainda está por escrever.</p>
          <Facts items={[['Em binário', '1110'], ['Em hexadecimal', '0xE'], ['Até aos 18', 'faltam 4']]} />
        </Scene>

        <Scene name="portugal">
          <Lines lines={['Portugal.']} />
          <p className="body">É daqui que programo, no canto mais ocidental da Europa continental.</p>
          <Facts items={[['Hora aqui', <time data-live="clock" key="t">--:--</time>], ['Língua', 'Português'], ['Ponto mais a oeste', 'Cabo da Roca']]} />
        </Scene>

        <Scene name="codigo">
          <Lines lines={['Isto é', 'código.']} />
          <pre tabIndex="0" aria-label="A função que vira as teclas"><code>{source.trim()}</code></pre>
          <p className="live" aria-hidden="true">
            virar(<b data-live="scroll">0.000</b>, 0.5) = <b data-live="angle">0°</b>
          </p>
          <p className="body">É esta a função que está a virar as teclas. O teu scroll é o primeiro argumento.</p>
        </Scene>

        <Scene name="web">
          <Lines lines={['Faço', 'sites.']} />
          <p className="body">Com três linguagens, cada uma com o seu trabalho.</p>
          <Facts items={[['HTML', 'A estrutura da página'], ['CSS', 'O aspeto e a cor'], ['JavaScript', 'O que acontece quando mexes']]} />
        </Scene>

        <Scene name="cubo">
          <Lines lines={['Também', 'em 3D.']} />
          <p className="body">Um site pode ter profundidade, luz e sombra, sem vídeo nenhum.</p>
          <Facts items={[['React', 'Divide a página em peças'], ['Three.js', 'Desenha na placa gráfica'], ['Neste momento', <span key="n"><span data-live="count">milhares de</span> teclas em 3D</span>]]} />
        </Scene>

        <Scene name="ferramentas">
          <Lines lines={['Fora do', 'browser.']} />
          <p className="body">Nem tudo o que se programa é uma página.</p>
          <Facts items={[['Python', 'Scripts e automatização'], ['Lua', 'Lógica dentro de jogos'], ['C++', 'Quando a velocidade conta'], ['C#', 'Programas e jogos em Unity']]} />
        </Scene>

        <Scene name="ciclo">
          <Lines lines={['Falhar', 'faz parte.']} />
          <p className="body">Programar é dar esta volta muitas vezes, até o erro desaparecer.</p>
          <Facts items={[['1. Escrever', 'A primeira ideia'], ['2. Testar', 'Ver o que acontece'], ['3. Falhar', 'Quase sempre'], ['4. Corrigir', 'E voltar ao início']]} />
        </Scene>

        <Scene name="casa">
          <Lines lines={['Marta’s', 'Home.']} />
          <p className="body">Dizes quantas divisões queres decorar, escolhes as peças e envias a lista. A casa está toda em 3D.</p>
          <Facts items={[['Feito com', 'React e Three.js'], ['Dados', 'Supabase'], ['Luz', 'De dia ou de noite']]} />
          <a className="button" href={PROJECTS[0].link} target="_blank" rel="noreferrer">Entrar na casa</a>
        </Scene>

        <Scene name="projetos">
          <Lines lines={['Projetos.']} />
          <div className="strip" style={{ '--steps': PROJECTS.length - 1 }}>
            {PROJECTS.map(({ image, name, text, link }) => (
              <figure key={name}>
                <img src={image} width="1280" height="800" alt={link ? `Página de entrada: ${name}` : `Três momentos do anúncio ${name}`} />
                <figcaption>
                  <strong>{name}</strong> {text}
                  {link && <a href={link} target="_blank" rel="noreferrer" aria-label={`Ver o site ${name}`}>Ver o site</a>}
                </figcaption>
              </figure>
            ))}
          </div>
        </Scene>

        <Scene name="numeros">
          <Lines lines={['Este site,', 'em números.']} />
          <p className="body">Nenhuma destas formas foi descarregada. São todas calculadas por código.</p>
          <Facts items={[['Cenas', SCENES], ['Teclas em 3D', <span data-live="total" key="t">milhares</span>], ['Modelos descarregados', 0], ['Altura da página', `${Math.round(LAST * SCENE_SCREENS + 1)} ecrãs`]]} />
        </Scene>

        <Scene name="teclado">
          <Lines lines={['Agora', 'escreve tu.']} />
          <p className="body mouse">Cinco palavras, contra o relógio. Começa a escrever.</p>
          <p className="body finger">Toca nas teclas. Elas afundam contigo.</p>
          <p className="typed"><b data-live="done" /><span data-live="rest" /></p>
          <p className="score" data-live="score" role="status" />
        </Scene>

        <Scene name="fim">
          <Lines lines={['Januário', 'vem de', 'janeiro.']} />
          <p className="body">É o mês em que tudo começa. A tecla que falta nesta parede está guardada para o próximo projeto.</p>
          <a className="button" href="#inicio">Voltar ao início</a>
        </Scene>

        <button className="sound" type="button" aria-pressed="false">Ligar som</button>

        <nav aria-label="Cenas">
          {CHAPTERS.map(([id, label]) => (
            <a href={`#${id}`} key={id}><span>{label}</span></a>
          ))}
        </nav>
      </div>
    </main>
  )
}
