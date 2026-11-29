// @vitest-environment node
import { describe, expect, it } from 'vitest';
import {
  ARQUIVOS_ESPERADOS,
  achados,
  arquivosForaDoEsperado,
  dllsImportadas,
  lerDotenv,
  procurados,
  propriedadesDeFabrica,
  runtimeDoVisualC,
} from './conferir-msi.ts';

const CHAVE = 'chave-de-teste-da-organizacao';

describe('procurados', () => {
  it('pega os valores secretos do ambiente e do .env pelo nome, sem os curtos e os outros', () => {
    const lista = procurados(
      { GRAFITE_CHAVE: CHAVE, GRAFITE_AMBIENTE: 'desenvolvimento', PATH: 'C:\\Windows' },
      { GRAFITE_ORIGEM_DOS_LINKS: 'https://grafite.empresa.local', GRAFITE_COLETOR_TOKEN: 'curto' },
    );
    expect(lista.map(({ nome }) => nome)).toEqual([
      'um endereço local com porta',
      'o GRAFITE_CHAVE do ambiente',
      'o GRAFITE_ORIGEM_DOS_LINKS do .env',
    ]);
  });

  it('não repete o valor que está nos dois', () => {
    const lista = procurados(
      { GRAFITE_CHAVE: CHAVE },
      { GRAFITE_ABA_CHAVE_DE_DESENVOLVIMENTO: CHAVE },
    );
    expect(lista).toHaveLength(2);
  });

  it('acha o valor como texto, mesmo com os caracteres de expressão regular', () => {
    const lista = procurados({ GRAFITE_SERVIDOR: 'https://grafite.empresa.local:8443/a?b=(c)' });
    const conteudo = Buffer.from('x https://grafite.empresa.local:8443/a?b=(c) y');
    expect(achados(conteudo, lista)).toEqual(['o GRAFITE_SERVIDOR do ambiente']);
  });
});

describe('lerDotenv', () => {
  it('lê os valores, sem os comentários e sem as aspas', () => {
    const texto =
      '# comentário\nGRAFITE_CHAVE="com aspas"\r\nGRAFITE_SERVIDOR = http://x:1\n\nVAZIO=';
    expect(lerDotenv(texto)).toEqual({
      GRAFITE_CHAVE: 'com aspas',
      GRAFITE_SERVIDOR: 'http://x:1',
      VAZIO: '',
    });
  });
});

describe('achados', () => {
  const lista = procurados({ GRAFITE_CHAVE: CHAVE });

  it('acha o endereço local com porta, e não o do IPC do Tauri nem o de exemplo sem esquema', () => {
    expect(achados(Buffer.from('devUrl http://localhost:5176/'), lista)).toEqual([
      'um endereço local com porta',
    ]);
    expect(achados(Buffer.from('http://127.0.0.1:5173'), lista)).toHaveLength(1);
    expect(achados(Buffer.from('http://ipc.localhost/ e 127.0.0.1:34254'), lista)).toEqual([]);
  });

  it('acha o valor em UTF-16, nos dois alinhamentos', () => {
    const emUtf16 = Buffer.from(CHAVE, 'utf16le');
    expect(achados(emUtf16, lista)).toEqual(['o GRAFITE_CHAVE do ambiente']);
    expect(achados(Buffer.concat([Buffer.from([0]), emUtf16]), lista)).toEqual([
      'o GRAFITE_CHAVE do ambiente',
    ]);
  });
});

describe('arquivosForaDoEsperado', () => {
  it('aceita só o programa da aba e o serviço', () => {
    expect(arquivosForaDoEsperado([...ARQUIVOS_ESPERADOS])).toEqual([]);
    expect(
      arquivosForaDoEsperado([...ARQUIVOS_ESPERADOS, 'CommonAppData/Grafite/Aba/aparelho']),
    ).toEqual(['o arquivo CommonAppData/Grafite/Aba/aparelho, que o MSI não instala']);
    expect(arquivosForaDoEsperado(['PFiles/Grafite Aba/grafite-aba.exe'])).toEqual([
      'a falta do arquivo PFiles/Grafite Aba/grafite-aba-servico.exe',
    ]);
  });
});

describe('propriedadesDeFabrica', () => {
  it('recusa o servidor, a chave e a entrada com valor no MSI', () => {
    expect(propriedadesDeFabrica(['ProductName', 'ARPNOREPAIR'])).toEqual([]);
    expect(propriedadesDeFabrica(['GRAFITE_SERVIDOR', 'GRAFITE_CHAVE'])).toEqual([
      'a propriedade GRAFITE_SERVIDOR com valor de fábrica',
      'a propriedade GRAFITE_CHAVE com valor de fábrica',
    ]);
  });
});

/**
 * Um executável PE32+ mínimo, com uma seção só, que começa na tabela de importação: um descritor
 * por DLL, o descritor vazio do fim e os nomes.
 */
function executavelQueImporta(dlls: readonly string[]): Buffer {
  const exe = Buffer.alloc(0x400);
  exe.write('MZ', 0, 'latin1');
  exe.writeUInt32LE(0x40, 0x3c);
  exe.write('PE\0\0', 0x40, 'latin1');
  exe.writeUInt16LE(0x8664, 0x44);
  exe.writeUInt16LE(1, 0x46);
  exe.writeUInt16LE(0xf0, 0x54);
  exe.writeUInt16LE(0x20b, 0x58);
  exe.writeUInt32LE(0x1000, 0x58 + 112 + 8);
  exe.writeUInt32LE(20 * (dlls.length + 1), 0x58 + 112 + 12);
  const secao = 0x58 + 0xf0;
  exe.write('.idata', secao, 'latin1');
  exe.writeUInt32LE(0x200, secao + 8);
  exe.writeUInt32LE(0x1000, secao + 12);
  exe.writeUInt32LE(0x200, secao + 16);
  exe.writeUInt32LE(0x200, secao + 20);
  let nome = 20 * (dlls.length + 1);
  dlls.forEach((dll, i) => {
    exe.writeUInt32LE(0x1000 + nome, 0x200 + 20 * i + 12);
    exe.write(`${dll}\0`, 0x200 + nome, 'latin1');
    nome += dll.length + 1;
  });
  return exe;
}

describe('dllsImportadas', () => {
  it('lê as DLLs da tabela de importação do executável', () => {
    expect(
      dllsImportadas(
        executavelQueImporta([
          'KERNEL32.dll',
          'VCRUNTIME140.dll',
          'api-ms-win-crt-runtime-l1-1-0.dll',
        ]),
      ),
    ).toEqual(['KERNEL32.dll', 'VCRUNTIME140.dll', 'api-ms-win-crt-runtime-l1-1-0.dll']);
    expect(dllsImportadas(executavelQueImporta([]))).toEqual([]);
  });

  it('não lê nada do que não é executável', () => {
    expect(dllsImportadas(Buffer.from('O texto de um arquivo qualquer.'))).toEqual([]);
    expect(dllsImportadas(Buffer.alloc(0))).toEqual([]);
  });
});

describe('runtimeDoVisualC', () => {
  it('acha o runtime do Visual C++, e não o do Windows nem o UCRT', () => {
    expect(
      runtimeDoVisualC([
        'KERNEL32.dll',
        'VCRUNTIME140.dll',
        'vcruntime140_1.dll',
        'MSVCP140.dll',
        'api-ms-win-crt-runtime-l1-1-0.dll',
        'ucrtbase.dll',
      ]),
    ).toEqual(['VCRUNTIME140.dll', 'vcruntime140_1.dll', 'MSVCP140.dll']);
  });
});
