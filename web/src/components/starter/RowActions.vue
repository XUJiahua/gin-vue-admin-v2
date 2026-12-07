<template><div class="starter-row-actions"><slot /></div></template>
<style scoped>
.starter-row-actions { display: flex; flex-wrap: wrap; align-items: center; gap: .5rem; }
.starter-row-actions :slotted(.el-button) { min-inline-size: 3.5rem; margin: 0; }
</style>
