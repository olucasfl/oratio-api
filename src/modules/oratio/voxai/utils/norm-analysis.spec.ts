import { formatAnalysisForPrompt, parseAnalysis, parsePlan, planToQuery, verifyQuotes } from './norm-analysis';

const fontes = [
  { ref: 'can. 1248', texto: 'Cumpre o preceito de participar na Missa quem a ela assiste onde quer que se celebre em rito católico, quer no próprio dia festivo quer na tarde do dia antecedente.' },
];

describe('norm-analysis', () => {
  it('lê o JSON mesmo cercado de texto e rejeita lixo', () => {
    const a = parseAnalysis('claro:\n```json\n{"trechos":[{"ref":"can. 1248","citacao":"x"}],"nao_diz":["a"],"sustentada":"s","tem_resposta":true}\n```');
    expect(a?.tem_resposta).toBe(true);
    expect(a?.nao_diz).toEqual(['a']);
    expect(parseAnalysis('sem json')).toBeNull();
    expect(parseAnalysis('{quebrado')).toBeNull();
  });

  it('mantém só citação que existe literalmente na fonte da mesma referência', () => {
    const a = parseAnalysis(JSON.stringify({
      trechos: [
        { ref: 'can. 1248', citacao: 'onde quer que se celebre em rito católico' },
        { ref: 'can. 1248', citacao: 'desde que seja a Missa do domingo' }, // inventada
        { ref: 'can. 9999', citacao: 'onde quer que se celebre em rito católico' }, // fonte errada
      ],
      nao_diz: ['que precise ser a liturgia do domingo'],
      sustentada: 'Basta assistir à Missa em rito católico no dia ou na véspera.',
      tem_resposta: true,
    }))!;
    const v = verifyQuotes(a, fontes);
    expect(v.trechos).toEqual([{ ref: 'can. 1248', citacao: 'onde quer que se celebre em rito católico' }]);
    expect(v.sustentada).toContain('Basta assistir');
  });

  it('sem nenhuma citação verificada, descarta a conclusão do analista', () => {
    const a = parseAnalysis(JSON.stringify({
      trechos: [{ ref: 'can. 1248', citacao: 'frase que não existe na fonte nenhuma' }],
      nao_diz: [], sustentada: 'conclusão inventada', tem_resposta: true,
    }))!;
    const v = verifyQuotes(a, fontes);
    expect(v.trechos).toEqual([]);
    expect(v.sustentada).toBe('');
    expect(v.tem_resposta).toBe(false);
  });

  it('formata a análise para o prompt, incluindo o que as fontes NÃO afirmam', () => {
    const txt = formatAnalysisForPrompt({
      trechos: [{ ref: 'can. 1248', citacao: 'na tarde do dia antecedente' }],
      nao_diz: ['que seja necessária a liturgia do domingo'],
      sustentada: 'Vale a Missa da véspera.',
      ressalvas: ['Domingos do Advento: Missa ritual proibida (IGMR 372).'],
      tem_resposta: true,
    });
    expect(txt).toContain('Citações VERIFICADAS');
    expect(txt).toContain('NÃO afirmam');
    expect(txt).toContain('RESPOSTA DIRETA (verificada): Vale a Missa da véspera.');
    expect(txt).toContain('Ressalvas segundo as próprias fontes');
    expect(txt).toContain('IGMR 372');
  });

  it('o plano de busca vira texto de consulta e rejeita lixo', () => {
    const plan = parsePlan('{"termos":["preceito","véspera"],"referencias":["cân. 1248","IGMR 372"]}')!;
    expect(planToQuery(plan)).toBe('preceito véspera cân. 1248 IGMR 372');
    expect(parsePlan('não é json')).toBeNull();
    expect(parsePlan('{"termos":[],"referencias":[]}')).toBeNull();
    expect(parsePlan('{"termos":[1,2],"referencias":"x"}')).toBeNull();
  });

  it('o prompt do analista manda comparar o caso exato e não traz resposta de exemplo para copiar', async () => {
    const { ANALYST_SYSTEM } = await import('./norm-analysis');
    expect(ANALYST_SYSTEM).toMatch(/compare o caso exato da pergunta/);
    expect(ANALYST_SYSTEM).not.toMatch(/basta assistir à Missa em rito católico no dia/);
  });

  it('a análise manda estruturar em 4 partes, sem orientação solta e sem referência fora das citações', () => {
    const txt = formatAnalysisForPrompt({ trechos: [], nao_diz: [], sustentada: '', ressalvas: [], tem_resposta: false });
    expect(txt).toMatch(/4 partes e NADA além delas/);
    expect(txt).toMatch(/SOMENTE referências/);
  });
});
