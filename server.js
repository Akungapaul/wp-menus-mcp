#!/usr/bin/env node
import { z } from 'zod';
import {
  WordPressRestClient,
  logger,
  createMcpServer,
  startServer
} from '@akungapaul/wp-mcp-shared';

const restClient = new WordPressRestClient({
  url: process.env.WORDPRESS_URL,
  username: process.env.WORDPRESS_USERNAME,
  appPassword: process.env.WORDPRESS_APP_PASSWORD
});

const tools = [
  {
    name: 'create_menu',
    description: 'Create a new navigation menu',
    inputSchema: z.object({
      name: z.string().describe('Menu name'),
      slug: z.string().optional().describe('Menu slug'),
      description: z.string().optional().describe('Menu description')
    }),
    handler: async (args) => {
      const menu = await restClient.createMenu(args);
      return {
        content: [{ type: 'text', text: JSON.stringify({ success: true, menu }, null, 2) }]
      };
    }
  },
  {
    name: 'update_menu',
    description: 'Update a navigation menu',
    inputSchema: z.object({
      id: z.number().describe('Menu ID'),
      name: z.string().optional().describe('New menu name'),
      description: z.string().optional().describe('New description')
    }),
    handler: async (args) => {
      const { id, ...data } = args;
      const menu = await restClient.updateMenu(id, data);
      return {
        content: [{ type: 'text', text: JSON.stringify({ success: true, menu }, null, 2) }]
      };
    }
  },
  {
    name: 'get_menus',
    description: 'List all navigation menus',
    inputSchema: z.object({}),
    handler: async () => {
      const menus = await restClient.getMenus();
      return {
        content: [{ type: 'text', text: JSON.stringify({ count: menus.length, menus }, null, 2) }]
      };
    }
  },
  {
    name: 'add_menu_item',
    description: 'Add an item to a navigation menu',
    inputSchema: z.object({
      menu_id: z.number().describe('Menu ID to add item to'),
      title: z.string().describe('Menu item title'),
      url: z.string().optional().describe('Custom URL (for custom links)'),
      object: z.string().optional().describe('Object type (post, page, category, etc.)'),
      object_id: z.number().optional().describe('ID of the object to link to'),
      parent: z.number().optional().describe('Parent menu item ID (for sub-items)'),
      position: z.number().optional().describe('Menu item position')
    }),
    handler: async (args) => {
      const { menu_id, ...itemData } = args;
      const item = await restClient.createMenuItem({ ...itemData, menus: menu_id });
      return {
        content: [{ type: 'text', text: JSON.stringify({ success: true, item }, null, 2) }]
      };
    }
  },
  {
    name: 'get_menu_items',
    description: 'Get all items in a specific menu',
    inputSchema: z.object({
      menu_id: z.number().describe('Menu ID')
    }),
    handler: async (args) => {
      const items = await restClient.getMenuItems(args.menu_id);
      return {
        content: [{ type: 'text', text: JSON.stringify({ menu_id: args.menu_id, count: items.length, items }, null, 2) }]
      };
    }
  },
  {
    name: 'delete_menu_item',
    description: 'Remove an item from a menu',
    inputSchema: z.object({
      item_id: z.number().describe('Menu item ID to delete')
    }),
    handler: async (args) => {
      await restClient.deleteMenuItem(args.item_id);
      return {
        content: [{ type: 'text', text: JSON.stringify({ success: true, deleted: args.item_id }, null, 2) }]
      };
    }
  },
  {
    name: 'set_menu_location',
    description: 'Assign a menu to a theme location',
    inputSchema: z.object({
      menu_id: z.number().describe('Menu ID'),
      location: z.string().describe('Theme location slug (e.g., "primary", "footer")')
    }),
    handler: async (args) => {
      // This typically requires updating theme mods
      const result = await restClient.post('/wp/v2/settings', {
        [`nav_menu_locations[${args.location}]`]: args.menu_id
      });
      return {
        content: [{ type: 'text', text: JSON.stringify({ success: true, menu_id: args.menu_id, location: args.location }, null, 2) }]
      };
    }
  }
];

const server = createMcpServer('wp-menus-mcp', '1.0.0', tools);
startServer(server);
logger.info('wp-menus-mcp server started');
