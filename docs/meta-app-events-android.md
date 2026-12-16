# Meta App Events — Android

O projeto usa `@capacitor-community/facebook-login@8.1.0`, compatível com Capacitor 8 e com a API nativa de App Events.

## Configuração obrigatória antes de enviar um build com eventos ativos

No Meta for Developers, crie/selecione o aplicativo Meta para Android e cadastre o pacote:

`com.mestredelcidio.cacapalavrasbrasil`

Depois preencha em `android/app/src/main/res/values/strings.xml` e adicione os metadados abaixo dentro de `<application>` em `android/app/src/main/AndroidManifest.xml` (a configuração fica deliberadamente desativada até existirem credenciais reais):

```xml
<meta-data android:name="com.facebook.sdk.ApplicationId" android:value="@string/facebook_app_id" />
<meta-data android:name="com.facebook.sdk.ClientToken" android:value="@string/facebook_client_token" />
```

Valores de strings:

- `facebook_app_id`: App ID numérico da Meta.
- `facebook_client_token`: Client Token do mesmo aplicativo.

Cadastre também a classe de Activity do Android e os key hashes de debug e release no painel Meta. Não coloque App Secret ou token da Conversions API no aplicativo.

## Eventos instrumentados no código

- `GameOpen`: abertura inicial da sessão do jogo.
- `Login`: login concluído.
- `CompleteRegistration`: cadastro concluído.
- `LevelStart`: início de fase, com número e modo.
- `LevelComplete`: fase concluída, com número e tempo.

O helper não interrompe o jogo se a configuração Meta estiver ausente ou se o envio falhar. A validação final exige build Android, instalação em dispositivo e confirmação no App Events Test do Meta.

## Limites desta etapa

Esta integração é o SDK/App Events nativo. Ela não configura a Conversions API server-side nem cria o aplicativo Meta, App ID ou Client Token. Esses dados precisam vir do painel Meta. Nenhuma credencial secreta deve ser commitada no Git.
