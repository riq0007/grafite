import { ListaDosChamados, TITULO_DA_LISTA } from './lista/ListaDosChamados.tsx';
import { PERMISSOES_DE_VER } from './permissoes.ts';
import { TelaDosChamados } from './TelaDosChamados.tsx';

/** A Lista dos chamados (spec modulo-chamados), para quem vê os chamados. */
export function ListaDeChamados() {
  return (
    <TelaDosChamados
      titulo={TITULO_DA_LISTA}
      permissoes={PERMISSOES_DE_VER}
      semAcesso="aos chamados"
    >
      <ListaDosChamados />
    </TelaDosChamados>
  );
}
