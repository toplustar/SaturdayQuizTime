<script setup lang="ts">
import {
  Body,
  Container,
  Font,
  Head,
  Html,
  Preview,
  Tailwind,
} from "@vue-email/components";
import { type BaseEmailProps, tailwind_config } from "../email_utils";

defineProps<BaseEmailProps>();
</script>

<template>
  <Tailwind :config="tailwind_config">
    <Html lang="en">
      <Head>
        <title>{{ title }}</title>
        <Font
          font-family="Roboto"
          fallback-font-family="Verdana"
          :web-font="{
            url: 'https://fonts.gstatic.com/s/roboto/v27/KFOmCnqEu92Fr1Mu4mxKKTU1Kg.woff2',
            format: 'woff2',
          }"
          :font-weight="400"
          font-style="normal"
        />
      </Head>
      <Preview>{{ preview }}</Preview>
      <Body
        class="bg-white"
        :style="{
          fontFamily: 'Roboto',
        }"
      >
        <Container
          class="mx-auto p-[20px] max-w-[465px] border border-solid border-gray-300"
        >
          <slot />
        </Container>
      </Body>
    </Html>
  </Tailwind>
</template>
