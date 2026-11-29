// O runtime do Visual C++ ligado ao serviço, e o UCRT, que é do Windows, dinâmico, como o
// tauri-build faz com a aba (change aba-dos-colaboradores, tarefa 7.3). Sem isso, o serviço pede o
// VCRUNTIME140.dll, que um Windows limpo não tem: num Windows Server 2019 recém-instalado, ele saía
// com 0xC0000135 antes de falar com o gerenciador de serviços, e o MSI falhava com o erro 1920.
fn main() {
    static_vcruntime::metabuild();
}
