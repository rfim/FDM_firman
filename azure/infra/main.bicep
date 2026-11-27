// The Azure resources around the Fabric workspace. Deploy: az deployment group create -g rg-nexus -f main.bicep
// Fabric capacity and workspace are created in the Fabric admin portal (or the Fabric REST API).
param location string = resourceGroup().location
param prefix string = 'nexus'

// ADLS Gen2: landing zone for files the client sends, shortcut into OneLake
resource lake 'Microsoft.Storage/storageAccounts@2023-05-01' = {
  name: '${prefix}lake${uniqueString(resourceGroup().id)}'
  location: location
  sku: { name: 'Standard_ZRS' }
  kind: 'StorageV2'
  properties: { isHnsEnabled: true, minimumTlsVersion: 'TLS1_2', allowBlobPublicAccess: false, allowSharedKeyAccess: false }
}

// Key Vault: the email-hash salt and nothing else that matters ever sits in code
resource kv 'Microsoft.KeyVault/vaults@2023-07-01' = {
  name: '${prefix}-kv-${uniqueString(resourceGroup().id)}'
  location: location
  properties: { tenantId: subscription().tenantId, sku: { family: 'A', name: 'standard' }, enableRbacAuthorization: true, enablePurgeProtection: true }
}

// Azure AI Search: policy documents, security-trimmed by Entra ID group
resource search 'Microsoft.Search/searchServices@2024-06-01-preview' = {
  name: '${prefix}-search-${uniqueString(resourceGroup().id)}'
  location: location
  sku: { name: 'basic' }
  properties: { disableLocalAuth: true, semanticSearch: 'standard' }
}

// Azure OpenAI: chat + embeddings, Entra ID auth only
resource aoai 'Microsoft.CognitiveServices/accounts@2024-10-01' = {
  name: '${prefix}-aoai-${uniqueString(resourceGroup().id)}'
  location: location
  kind: 'OpenAI'
  sku: { name: 'S0' }
  properties: { disableLocalAuth: true, publicNetworkAccess: 'Enabled', customSubDomainName: '${prefix}-aoai-${uniqueString(resourceGroup().id)}' }
}

output lakeName string = lake.name
output keyVault string = kv.name
output searchEndpoint string = 'https://${search.name}.search.windows.net'
output aoaiEndpoint string = aoai.properties.endpoint
